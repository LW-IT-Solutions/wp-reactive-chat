<?php
/**
 * The customer data endpoint: POST /wp-json/reactive-chat/v1/kundendaten.
 *
 * @package ReactiveChat
 */

defined( 'ABSPATH' ) || exit;

/**
 * reactive.chat fetches the orders of ONE confirmed customer here, per
 * question:
 *
 *   POST .../reactive-chat/v1/kundendaten
 *   X-RC-Zeit:     1791196400
 *   X-RC-Signatur: hex(HMAC_SHA256(ENDPOINT_SECRET, time . '.' . rawBody))
 *   { "user_id": "4711", "anliegen": "bestellung", "referenz": "2026-0815",
 *     "sprache": "de", "nonce": "<32 hex>" }
 *
 * Answer 200: { "bestellungen": [ ... ] } in the fixed schema.
 *
 * ONLY THE SIGNED BODY COUNTS. Only $request->get_body() is read, never
 * get_param(): WP_REST_Request merges query parameters (?user_id=...) into the
 * parameters, and those are not signed. The logged-in session (cookie) plays
 * no role either - the endpoint never asks get_current_user_id().
 *
 * The route still declares its fields as args (type check and sanitizing
 * callbacks), and the values from the signed body are sanitized with the same
 * WordPress functions where they are read (read_body()), before any use.
 *
 * reactive.chat only sends user IDs it received in a valid, unexpired userHash
 * signed by this shop (identify()); reactive.chat checks that userHash on its
 * servers. This endpoint checks the endpoint signature, which proves the
 * caller is reactive.chat, and then trusts the user ID in the signed body.
 */
final class Reactive_Chat_Rest {

	const NAMESPACE_V1 = 'reactive-chat/v1';
	const ROUTE        = '/kundendaten';

	/** Largest accepted body (bytes); reactive.chat sends about 200. */
	const MAX_BODY = 4096;

	/** The user ID of the test button in the reactive.chat account. */
	const TEST_USER = 'rc-test';

	/** Set hooks. */
	public static function init() {
		add_action( 'rest_api_init', array( __CLASS__, 'register' ) );
	}

	/** Registers the route. */
	public static function register() {
		register_rest_route(
			self::NAMESPACE_V1,
			self::ROUTE,
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'handle' ),
				'permission_callback' => array( __CLASS__, 'permission' ),
				'args'                => self::args(),
			)
		);
	}

	/**
	 * The fields of the request body.
	 *
	 * @return array
	 */
	public static function args() {
		$text = array(
			'type'              => array( 'string', 'integer', 'null' ),
			'validate_callback' => array( __CLASS__, 'validate_field' ),
			'sanitize_callback' => 'sanitize_text_field',
		);
		$key  = array(
			'type'              => array( 'string', 'null' ),
			'validate_callback' => array( __CLASS__, 'validate_field' ),
			'sanitize_callback' => 'sanitize_key',
		);
		return array(
			'user_id'  => $text + array( 'description' => 'WordPress user ID of the customer, signed by this shop.' ),
			'anliegen' => $key + array( 'description' => 'Kind of question, e.g. bestellung or test.' ),
			'referenz' => $text + array( 'description' => 'Order, invoice or tracking number from the chat (a filter only).' ),
			'sprache'  => $key + array( 'description' => 'Language code of the visitor, e.g. de or es-mx.' ),
			'nonce'    => $text + array( 'description' => 'One-time value against replays.' ),
		);
	}

	/**
	 * A body field is a string, an integer or null - never an array or object.
	 *
	 * @param mixed $value Value.
	 * @return bool
	 */
	public static function validate_field( $value ) {
		return null === $value || is_string( $value ) || is_int( $value );
	}

	/**
	 * Reads the signed body and sanitizes every field that is used.
	 *
	 * @param string $body Raw request body.
	 * @return array|null { user_id, anliegen, referenz, sprache, nonce } as strings; null = no JSON object.
	 */
	public static function read_body( $body ) {
		$data = json_decode( (string) $body, true );
		return is_array( $data ) ? self::clean( $data ) : null;
	}

	/**
	 * The used fields of a decoded body, sanitized.
	 *
	 * @param array $data Decoded body.
	 * @return array
	 */
	public static function clean( array $data ) {
		$text = static function ( $key ) use ( $data ) {
			return isset( $data[ $key ] ) && ( is_string( $data[ $key ] ) || is_int( $data[ $key ] ) ) ? sanitize_text_field( (string) $data[ $key ] ) : '';
		};
		$key  = static function ( $name ) use ( $data ) {
			return isset( $data[ $name ] ) && is_string( $data[ $name ] ) ? sanitize_key( $data[ $name ] ) : '';
		};
		return array(
			'user_id'  => $text( 'user_id' ),
			'anliegen' => $key( 'anliegen' ),
			'referenz' => $text( 'referenz' ),
			'sprache'  => $key( 'sprache' ),
			'nonce'    => $text( 'nonce' ),
		);
	}

	/**
	 * The full address of the endpoint (for the settings page).
	 *
	 * @return string
	 */
	public static function url() {
		return rest_url( self::NAMESPACE_V1 . self::ROUTE );
	}

	/**
	 * Mode, body size, signature, time window, nonce - in this order. The
	 * nonce is only consumed AFTER a valid signature: otherwise anybody without
	 * the secret could block foreign nonces in advance.
	 *
	 * @param WP_REST_Request $request Request.
	 * @return true|WP_Error
	 */
	public static function permission( $request ) {
		if ( ! Reactive_Chat_Options::pull_enabled() ) {
			return new WP_Error( 'rc_disabled', __( 'The customer data endpoint is switched off.', 'reactive-chat' ), array( 'status' => 404 ) );
		}
		$body = (string) $request->get_body();
		if ( strlen( $body ) > self::MAX_BODY ) {
			return new WP_Error( 'rc_too_large', __( 'Request too large.', 'reactive-chat' ), array( 'status' => 413 ) );
		}
		$error = Reactive_Chat_Signature::check(
			Reactive_Chat_Options::secret( Reactive_Chat_Options::SECRET_ENDPOINT ),
			$request->get_header( 'x_rc_zeit' ),
			$request->get_header( 'x_rc_signatur' ),
			$body,
			time()
		);
		if ( '' !== $error ) {
			// One reason for all cases: without the secret nobody learns whether
			// it was the time, the format or the value.
			return new WP_Error( 'rc_signature', __( 'Invalid or expired signature.', 'reactive-chat' ), array( 'status' => 401 ) );
		}
		$data = self::read_body( $body );
		if ( null === $data ) {
			return new WP_Error( 'rc_bad_json', __( 'The request body is not valid JSON.', 'reactive-chat' ), array( 'status' => 400 ) );
		}
		if ( ! Reactive_Chat_Nonce::valid( $data['nonce'] ) ) {
			return new WP_Error( 'rc_bad_nonce', __( 'Missing or invalid nonce.', 'reactive-chat' ), array( 'status' => 400 ) );
		}
		if ( ! Reactive_Chat_Nonce::claim( $data['nonce'] ) ) {
			return new WP_Error( 'rc_replay', __( 'This request was already processed.', 'reactive-chat' ), array( 'status' => 409 ) );
		}
		return true;
	}

	/**
	 * Builds the answer.
	 *
	 * @param WP_REST_Request $request Request (already checked).
	 * @return WP_REST_Response
	 */
	public static function handle( $request ) {
		$data     = self::read_body( (string) $request->get_body() );
		$response = new WP_REST_Response( self::answer( null !== $data ? $data : array(), Reactive_Chat_Options::fields() ), 200 );
		$response->header( 'Cache-Control', 'no-store, private' );
		return $response;
	}

	/**
	 * The core of the answer, without HTTP.
	 *
	 * @param array    $data   The signed body (decoded; sanitized again here).
	 * @param string[] $fields Effective paths.
	 * @return array { bestellungen: array[] }
	 */
	public static function answer( array $data, array $fields ) {
		$empty   = array( 'bestellungen' => array() );
		$data    = self::clean( $data );
		$user_id = $data['user_id'];
		$concern = $data['anliegen'];

		// The test button in the account (and the self-test of this plugin):
		// signature and reachability only, no data.
		if ( 'test' === $concern || self::TEST_USER === $user_id ) {
			return $empty;
		}
		// Only a real WordPress user ID. "0" would be all guest orders.
		if ( ! preg_match( '/^[1-9][0-9]{0,19}$/', $user_id ) ) {
			return $empty;
		}
		$user_id   = absint( $user_id );
		$reference = Reactive_Chat_Schema::normalize_reference( $data['referenz'] );

		$switched = false;
		$locale   = self::locale_for( $data['sprache'] );
		if ( '' !== $locale && function_exists( 'switch_to_locale' ) ) {
			// Status names ("Completed", "Abgeschlossen", ...) in the visitor's
			// language, if the language pack is installed.
			$switched = switch_to_locale( $locale );
		}
		try {
			$orders = Reactive_Chat_Orders::for_customer( $user_id, $reference, $fields );
		} finally {
			if ( $switched ) {
				restore_previous_locale();
			}
		}
		return array( 'bestellungen' => $orders );
	}

	/**
	 * The installed WordPress locale for the visitor's language code, or ''.
	 *
	 * @param mixed $language Language code from reactive.chat ("de", "pl", "es-mx", ...).
	 * @return string
	 */
	public static function locale_for( $language ) {
		if ( ! is_string( $language ) || ! preg_match( '/^([a-z]{2,3})(?:-([a-z]{2}))?$/', $language, $m ) ) {
			return '';
		}
		if ( 'en' === $m[1] && empty( $m[2] ) ) {
			return 'en_US';
		}
		$installed = function_exists( 'get_available_languages' ) ? get_available_languages() : array();
		if ( ! is_array( $installed ) ) {
			return '';
		}
		if ( ! empty( $m[2] ) ) {
			$exact = $m[1] . '_' . strtoupper( $m[2] );
			if ( in_array( $exact, $installed, true ) ) {
				return $exact;
			}
		}
		foreach ( $installed as $locale ) {
			if ( is_string( $locale ) && ( $locale === $m[1] || 0 === strpos( $locale, $m[1] . '_' ) ) ) {
				return $locale;
			}
		}
		return '';
	}
}
