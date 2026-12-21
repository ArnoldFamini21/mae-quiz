<?php
/**
 * Plugin Name: MAE Attachment Style Quiz
 * Description: Loads the Quick Snapshot and Full Assessment on the Attachment Style Quiz page. All quiz files are served by WordPress.
 * Version: 1.0.1
 * Requires at least: 6.5
 * Requires PHP: 7.4
 * Update URI: https://github.com/ArnoldFamini21/mae-quiz
 */

defined( 'ABSPATH' ) || exit;

// The build includes exactly one entry module and stylesheet with hashed filenames.
add_action( 'wp_enqueue_scripts', static function () {
    if ( ! is_page( 'attachment-style-quiz' ) || ! function_exists( 'wp_enqueue_script_module' ) ) {
        return;
    }

    $scripts = glob( __DIR__ . '/assets/index-*.js' );
    $styles  = glob( __DIR__ . '/assets/index-*.css' );
    if ( ! $scripts || ! $styles || 1 !== count( $scripts ) || 1 !== count( $styles ) ) {
        return;
    }

    $base = plugin_dir_url( __FILE__ );
    $css  = $base . 'assets/' . basename( $styles[0] );
    $js   = $base . 'assets/' . basename( $scripts[0] );
    wp_enqueue_style( 'mae-quiz-fonts', $base . 'fonts/fonts.css', array(), '1.0.1' );
    wp_enqueue_script_module( 'mae-attachment-quiz', $js, array(), null );

    // Preload the component styles without applying their reset to the site.
    add_action( 'wp_head', static function () use ( $css ) {
        printf( '<link id="mae-quiz-styles" rel="preload" as="style" href="%s">' . "\n", esc_url( $css ) );
    }, 8 );
} );
