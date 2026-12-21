"""Build the installable quiz and a static page for checking the same assets."""

import os
from pathlib import Path
import re
import subprocess
import tarfile
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile

HERE = Path(__file__).resolve().parent
DIST = HERE.parent / 'dist'
SLUG = 'mae-attachment-quiz'
FONTS = (
    ('inter', '5.3.2', 'MAE Inter', '100 900'),
    ('playfair-display', '5.3.1', 'MAE Playfair', '400 900'),
)


def local_fonts():
    """Only copy the OFL and two Latin WOFF2 faces from each pinned package."""
    fonts = DIST / 'fonts'
    fonts.mkdir(exist_ok=True)
    css = []
    with TemporaryDirectory() as tmp:
        for slug, version, family, weights in FONTS:
            spec = f'@fontsource-variable/{slug}@{version}'
            archive = subprocess.check_output(
                ['npm', 'pack', '--ignore-scripts', '--silent', spec], cwd=tmp, text=True
            ).strip()
            with tarfile.open(Path(tmp) / archive) as package:
                license_file = next(name for name in package.getnames() if name in (
                    'package/LICENSE', 'package/LICENSE.txt', 'package/OFL.txt', 'package/OFL'
                ))
                license_text = package.extractfile(license_file).read()
                (fonts / f'{slug}-LICENSE.txt').write_bytes(license_text)
                for style in ('normal', 'italic'):
                    name = f'{slug}-latin-wght-{style}.woff2'
                    data = package.extractfile(f'package/files/{name}').read()
                    if not data.startswith(b'wOF2'):
                        raise ValueError(f'Invalid font: {name}')
                    (fonts / name).write_bytes(data)
                    css.append(f"@font-face{{font-family:'{family}';font-style:{style};"
                               f"font-weight:{weights};font-display:swap;"
                               f"src:url('./{name}') format('woff2')}}")
    (fonts / 'fonts.css').write_text('\n'.join(css) + '\n', encoding='utf-8')
    return fonts


def shadow_styles(path):
    # A shadow stylesheet cannot register @property in every browser. Give
    # Tailwind its defaults locally without registering them on the WP theme.
    css = path.read_text(encoding='utf-8')
    values = []
    for key, body in re.findall(r'@property\s+(--tw-[\w-]+)\s*\{([^}]+)\}', css):
        match = re.search(r'initial-value\s*:\s*([^;}]+)', body)
        if match:
            values.append(f'{key}:{match.group(1)}')
    if values:
        css = ('@layer properties{:where(.mae-quiz,.mae-quiz *,'
               '.mae-quiz *::before,.mae-quiz *::after){' + ';'.join(values) + '}}\n' + css)
    return css


def main():
    # The standalone production site never publishes the WordPress installer.
    if os.environ.get('NETLIFY') and os.environ.get('CONTEXT') == 'production':
        return
    assets = DIST / 'assets'
    entry, = assets.glob('index-*.js')
    styles, = assets.glob('index-*.css')
    fonts = local_fonts()
    plugin = HERE / f'{SLUG}.php'
    archive = DIST / f'{SLUG}.zip'
    component_css = shadow_styles(styles)
    with ZipFile(archive, 'w', ZIP_DEFLATED) as bundle:
        bundle.write(plugin, f'{SLUG}/{plugin.name}')
        for asset in sorted(assets.glob('*.js')):
            bundle.write(asset, f'{SLUG}/assets/{asset.name}')
        bundle.writestr(f'{SLUG}/assets/{styles.name}', component_css)
        for file in sorted(fonts.iterdir()):
            bundle.write(file, f'{SLUG}/fonts/{file.name}')
    with ZipFile(archive) as bundle:
        if bundle.testzip() is not None:
            raise ValueError('Failed ZIP validation')
        print(f'{archive.name}: {len(bundle.namelist())} files, {archive.stat().st_size} bytes')

    preview = DIST / 'wordpress-preview'
    preview.mkdir(exist_ok=True)
    (preview / styles.name).write_text(component_css, encoding='utf-8')
    widget = (HERE / 'widget.html').read_text(encoding='utf-8')
    page = f'''<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>MAE WordPress preview</title><link rel="stylesheet" href="../fonts/fonts.css">
<link id="mae-quiz-styles" rel="preload" as="style" href="./{styles.name}">
<script type="module" src="../assets/{entry.name}"></script>
<style>body{{margin:0;font:16px system-ui}}.mae-page-label{{position:absolute;clip-path:inset(50%)}}
header,footer{{padding:30px 12px;background:#f6f1fa}}button{{background:orange}}</style></head>
<body><header>MAE WordPress preview · <a href="../{SLUG}.zip" download>Download plugin</a></header>
<main>{widget}</main><footer>End of assessment</footer></body></html>'''
    (preview / 'index.html').write_text(page, encoding='utf-8')


if __name__ == '__main__':
    main()
