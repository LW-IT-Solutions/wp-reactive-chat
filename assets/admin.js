/**
 * reactive.chat for WooCommerce - settings page.
 *
 * Copy button for the endpoint address, showing only the rows that apply
 * to the chosen modes, a preview of the chat button, a counter for the
 * field selection, show/hide for typed secrets, the section that is in
 * view, a note on unsaved changes and the busy state of the test buttons.
 * Without JavaScript every row stays visible and every form works.
 */
( function ( d ) {
	'use strict';

	var texts = window.reactiveChatAdmin || { copied: 'Copied', copy: 'Copy' };

	function each( selector, fn ) {
		Array.prototype.forEach.call( d.querySelectorAll( selector ), fn );
	}

	function fmt( text ) {
		var args = Array.prototype.slice.call( arguments, 1 );
		var next = 0;
		return String( text ).replace( /%(?:(\d)\$)?[sd]/g, function ( _, n ) {
			return String( args[ n ? n - 1 : next++ ] );
		} );
	}

	// Copy button.
	each( '.rc-copy-button', function ( button ) {
		button.addEventListener( 'click', function () {
			var field = d.getElementById( button.getAttribute( 'data-rc-copy' ) );
			if ( ! field ) {
				return;
			}
			var done = function () {
				button.textContent = texts.copied;
				button.classList.add( 'rc-copied' );
				window.setTimeout( function () {
					button.textContent = texts.copy;
					button.classList.remove( 'rc-copied' );
				}, 2000 );
			};
			if ( navigator.clipboard && window.isSecureContext ) {
				navigator.clipboard.writeText( field.value ).then( done, function () {
					field.select();
				} );
			} else {
				field.select();
				try {
					if ( d.execCommand( 'copy' ) ) {
						done();
					}
				} catch ( e ) {}
			}
		} );
	} );

	// Rows that depend on a mode.
	var mode = d.getElementById( 'rc-mode' );
	var consentRadios = d.querySelectorAll( 'input[name="consent_mode"]' );
	var source = d.getElementById( 'rc-consent-source' );

	function toggle( selector, show ) {
		each( selector, function ( row ) {
			row.classList.toggle( 'rc-hidden', ! show );
		} );
	}

	function update() {
		var m = mode ? mode.value : '';
		toggle( '.rc-pull-only', m === 'abruf' || m === 'beide' );
		toggle( '.rc-push-only', m === 'import' || m === 'beide' );

		var wait = false;
		Array.prototype.forEach.call( consentRadios, function ( radio ) {
			if ( radio.checked && radio.value === 'wait' ) {
				wait = true;
			}
			var card = radio.closest( '.rc-radio' );
			if ( card ) {
				card.classList.toggle( 'rc-radio-checked', radio.checked );
			}
		} );
		toggle( '.rc-wait-only', wait );
		var category = d.getElementById( 'rc-consent-category' );
		if ( category && wait ) {
			var row = category.closest( 'tr' );
			if ( row ) {
				row.classList.toggle( 'rc-hidden', ! source || source.value !== 'wp_consent_api' );
			}
		}
	}

	if ( mode ) {
		mode.addEventListener( 'change', update );
	}
	if ( source ) {
		source.addEventListener( 'change', update );
	}
	Array.prototype.forEach.call( consentRadios, function ( radio ) {
		radio.addEventListener( 'change', update );
	} );
	update();

	// Preview of the chat button: position, colour scheme, hidden button.
	var preview = d.getElementById( 'rc-preview' );
	var position = d.getElementById( 'rc-position' );
	var theme = d.getElementById( 'rc-theme' );
	var hidden = d.getElementById( 'rc-hide-launcher' );
	function drawPreview() {
		if ( ! preview ) {
			return;
		}
		var pos = position ? position.value : 'right';
		var off = hidden ? hidden.checked : false;
		preview.setAttribute( 'data-position', pos );
		preview.setAttribute( 'data-theme', theme ? theme.value : 'auto' );
		preview.classList.toggle( 'rc-preview-nobtn', off );
		d.getElementById( 'rc-preview-text' ).textContent = off ? texts.nobtn : ( pos === 'left' ? texts.left : texts.right );
	}
	if ( preview ) {
		preview.parentNode.hidden = false;
		[ position, theme, hidden ].forEach( function ( field ) {
			if ( field ) {
				field.addEventListener( 'change', drawPreview );
			}
		} );
		drawPreview();
	}

	// Counter and bar of the field selection.
	var fieldBoxes = d.querySelectorAll( '.rc-fields input[type="checkbox"]' );
	var fieldCount = d.getElementById( 'rc-fields-count' );
	var fieldFill = d.querySelector( '.rc-meter-fill' );
	function countFields() {
		var on = 0;
		Array.prototype.forEach.call( fieldBoxes, function ( box ) {
			if ( box.checked ) {
				on++;
			}
		} );
		if ( fieldCount ) {
			fieldCount.textContent = fmt( texts.fields, on, fieldBoxes.length );
		}
		if ( fieldFill ) {
			fieldFill.style.width = Math.round( on / Math.max( 1, fieldBoxes.length ) * 100 ) + '%';
		}
	}
	Array.prototype.forEach.call( fieldBoxes, function ( box ) {
		box.addEventListener( 'change', countFields );
	} );

	// Show or hide what was typed into a secret field. A saved secret is never in the page.
	each( '.rc-reveal', function ( button ) {
		var input = d.getElementById( button.getAttribute( 'aria-controls' ) );
		if ( ! input ) {
			return;
		}
		button.hidden = false;
		button.addEventListener( 'click', function () {
			var show = input.type === 'password';
			input.type = show ? 'text' : 'password';
			button.setAttribute( 'aria-pressed', show ? 'true' : 'false' );
			button.querySelector( '.screen-reader-text' ).textContent = show ? texts.hide : texts.show;
			var icon = button.querySelector( '.dashicons' );
			icon.classList.toggle( 'dashicons-visibility', ! show );
			icon.classList.toggle( 'dashicons-hidden', show );
		} );
	} );

	// Note on unsaved changes next to the save button.
	var settings = d.querySelector( '.rc-settings' );
	var dirty = d.getElementById( 'rc-dirty' );
	if ( settings && dirty ) {
		var mark = function () {
			dirty.hidden = false;
			settings.classList.add( 'rc-is-dirty' );
		};
		settings.addEventListener( 'input', mark );
		settings.addEventListener( 'change', mark );
	}

	// Busy state of the test and transfer buttons; the request itself is an ordinary form submit.
	each( '.rc-inline-form', function ( form ) {
		form.addEventListener( 'submit', function ( event ) {
			var button = form.querySelector( 'button[type="submit"]' );
			if ( button.getAttribute( 'aria-busy' ) === 'true' ) {
				event.preventDefault();
				return;
			}
			button.setAttribute( 'aria-busy', 'true' );
			form.querySelector( '.rc-button-label' ).textContent = texts.working;
			var spinner = form.querySelector( '.spinner' );
			if ( spinner ) {
				spinner.classList.add( 'is-active' );
			}
		} );
	} );

	// Mark the section in view in the section navigation.
	var links = d.querySelectorAll( '.rc-nav a' );
	if ( links.length && 'IntersectionObserver' in window ) {
		var current = function ( id ) {
			Array.prototype.forEach.call( links, function ( link ) {
				if ( link.getAttribute( 'href' ) === '#' + id ) {
					link.setAttribute( 'aria-current', 'true' );
				} else {
					link.removeAttribute( 'aria-current' );
				}
			} );
		};
		var observer = new IntersectionObserver( function ( entries ) {
			entries.forEach( function ( entry ) {
				if ( entry.isIntersecting ) {
					current( entry.target.id );
				}
			} );
		}, { rootMargin: '-45% 0px -50% 0px' } );
		Array.prototype.forEach.call( links, function ( link ) {
			var target = d.getElementById( link.getAttribute( 'href' ).slice( 1 ) );
			if ( target ) {
				observer.observe( target );
			}
		} );
	}
}( document ) );
