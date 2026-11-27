/**
 * reactive.chat for WooCommerce - settings page.
 *
 * Copy button for the endpoint address, showing only the rows that apply
 * to the chosen modes, a preview of the chat button (shop page with a fixed
 * bar, checkout), a counter for the field selection and an example order
 * that follows it, a diagram of what happens on a visit, checks while
 * typing, show/hide for typed secrets, the section that is in view, the
 * sections with unsaved changes (with "Discard changes" in an own dialog)
 * and the busy state of the test buttons. The script itself sends no requests.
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

	// Preview of the chat button: position, colour scheme, hidden button, a
	// fixed bar at the bottom edge (cookie banner) and the checkout page.
	var preview = d.getElementById( 'rc-preview' );
	var checkoutPreview = d.getElementById( 'rc-preview-checkout' );
	var position = d.getElementById( 'rc-position' );
	var theme = d.getElementById( 'rc-theme' );
	var hidden = d.getElementById( 'rc-hide-launcher' );
	var avoid = d.getElementById( 'rc-avoid-overlap' );
	var noCheckout = d.getElementById( 'rc-hide-on-checkout' );
	function drawPreview() {
		if ( ! preview ) {
			return;
		}
		var pos = position ? position.value : 'right';
		var off = hidden ? hidden.checked : false;
		var lift = avoid ? avoid.checked : false;
		var plain = noCheckout ? noCheckout.checked : false;
		[ preview, checkoutPreview ].forEach( function ( p ) {
			if ( p ) {
				p.setAttribute( 'data-position', pos );
				p.setAttribute( 'data-theme', theme ? theme.value : 'auto' );
			}
		} );
		preview.classList.toggle( 'rc-preview-nobtn', off );
		preview.classList.toggle( 'rc-preview-lift', lift );
		if ( checkoutPreview ) {
			checkoutPreview.classList.toggle( 'rc-preview-nobtn', off || plain );
		}
		var parts = [ off ? texts.nobtn : ( pos === 'left' ? texts.left : texts.right ) ];
		if ( ! off ) {
			parts.push( lift ? texts.barAvoid : texts.barOver );
		}
		parts.push( plain || off ? texts.checkout : texts.checkoutOn );
		d.getElementById( 'rc-preview-text' ).textContent = parts.join( ' ' );
	}
	if ( preview ) {
		preview.closest( '.rc-preview-wrap' ).hidden = false;
		[ position, theme, hidden, avoid, noCheckout ].forEach( function ( field ) {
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

	// Unsaved changes: which sections differ from the loaded page, with links
	// to them, and "Discard changes" behind the plugin's own dialog.
	var settings = d.querySelector( '.rc-settings' );
	var dirty = d.getElementById( 'rc-dirty' );
	var dirtyText = d.getElementById( 'rc-dirty-text' );
	var discard = d.getElementById( 'rc-discard' );
	var saveStatus = d.getElementById( 'rc-save-status' );
	function snapshot() {
		var state = {};
		Array.prototype.forEach.call( settings.elements, function ( el ) {
			if ( ! el.name || 'hidden' === el.type || 'submit' === el.type || 'button' === el.type ) {
				return;
			}
			var card = el.closest( 'section.rc-card' );
			var key = card ? card.id : '';
			state[ key ] = ( state[ key ] || '' ) + el.name + '=' + ( ( 'checkbox' === el.type || 'radio' === el.type ) ? ( el.checked ? el.value : '' ) : el.value ) + '&';
		} );
		return state;
	}
	if ( settings && dirty ) {
		var initial = snapshot();
		var compare = function () {
			var now = snapshot();
			var changed = Object.keys( initial ).filter( function ( key ) {
				return now[ key ] !== initial[ key ];
			} );
			dirty.hidden = ! changed.length;
			settings.classList.toggle( 'rc-is-dirty', changed.length > 0 );
			if ( discard ) {
				discard.hidden = ! changed.length;
			}
			if ( dirtyText ) {
				// The translated sentence around the links: "Unsaved changes in: %s".
				var parts = String( texts.dirtyIn ).split( '%s' );
				dirtyText.textContent = '';
				if ( changed.length ) {
					dirtyText.appendChild( d.createTextNode( parts[ 0 ] ) );
					changed.forEach( function ( key, i ) {
						var card = d.getElementById( key );
						var head = card ? card.querySelector( 'h2' ) : null;
						if ( ! head ) {
							return;
						}
						if ( i ) {
							dirtyText.appendChild( d.createTextNode( ', ' ) );
						}
						var link = d.createElement( 'a' );
						link.href = '#' + key;
						link.textContent = head.textContent;
						dirtyText.appendChild( link );
					} );
					dirtyText.appendChild( d.createTextNode( parts.slice( 1 ).join( '' ) ) );
				}
			}
		};
		settings.addEventListener( 'input', compare );
		settings.addEventListener( 'change', compare );
		if ( discard ) {
			discard.addEventListener( 'click', function () {
				ask( texts.discardAsk, texts.discard, discard, function () {
					settings.reset();
					[ 'rc-mode', 'rc-consent-source', 'rc-position' ].forEach( function ( id ) {
						var el = d.getElementById( id );
						if ( el ) {
							el.dispatchEvent( new Event( 'change', { bubbles: true } ) );
						}
					} );
					Array.prototype.forEach.call( settings.querySelectorAll( 'input[type="checkbox"], input[type="radio"]:checked' ), function ( el ) {
						el.dispatchEvent( new Event( 'change', { bubbles: true } ) );
					} );
					Array.prototype.forEach.call( settings.querySelectorAll( 'input[type="text"], input[type="url"], input[type="password"]' ), function ( el ) {
						el.dispatchEvent( new Event( 'input', { bubbles: true } ) );
					} );
					compare();
					if ( saveStatus ) {
						saveStatus.textContent = texts.discarded;
					}
					// The button that opened the dialog is hidden now: focus the save button.
					var submit = settings.querySelector( '[type="submit"]' );
					if ( submit ) {
						submit.focus();
					}
				} );
			} );
		}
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
	// Example order: which values reach the assistant, following the boxes.
	// Same rules as Reactive_Chat_Schema: the order number is always sent, the
	// currency only together with the total.
	var example = d.querySelectorAll( '.rc-x[data-rc-x]' );
	function drawExample() {
		var on = {};
		Array.prototype.forEach.call( fieldBoxes, function ( box ) {
			if ( box.checked ) {
				on[ box.value ] = true;
			}
		} );
		on[ 'bestellung.nummer' ] = true;
		if ( ! on[ 'bestellung.summe' ] ) {
			delete on[ 'bestellung.waehrung' ];
		}
		Array.prototype.forEach.call( example, function ( row ) {
			var sent = !! on[ row.getAttribute( 'data-rc-x' ) ];
			row.classList.toggle( 'rc-x-off', ! sent );
			var state = row.querySelector( '.rc-x-state' );
			if ( state ) {
				state.textContent = sent ? texts.sent : texts.stays;
			}
		} );
	}
	if ( example.length ) {
		Array.prototype.forEach.call( fieldBoxes, function ( box ) {
			box.addEventListener( 'change', drawExample );
		} );
		drawExample();
	}

	// What happens on a visit: follows the consent mode and the source.
	var cflow = d.getElementById( 'rc-cflow' );
	function drawFlow() {
		if ( ! cflow ) {
			return;
		}
		var wait = false;
		Array.prototype.forEach.call( consentRadios, function ( radio ) {
			if ( radio.checked && 'wait' === radio.value ) {
				wait = true;
			}
		} );
		var name = cflow.querySelector( '.rc-c-source' );
		if ( name && source ) {
			name.textContent = source.selectedIndex >= 0 ? source.options[ source.selectedIndex ].text : texts.noSource;
		}
		if ( cflow.getAttribute( 'data-mode' ) !== ( wait ? 'wait' : 'auto' ) ) {
			cflow.setAttribute( 'data-mode', wait ? 'wait' : 'auto' );
			cflow.classList.remove( 'rc-cflow-new' );
			void cflow.offsetWidth;
			cflow.classList.add( 'rc-cflow-new' );
		}
	}
	if ( cflow ) {
		Array.prototype.forEach.call( consentRadios, function ( radio ) {
			radio.addEventListener( 'change', drawFlow );
		} );
		if ( source ) {
			source.addEventListener( 'change', drawFlow );
		}
		drawFlow();
	}

	// Checks while typing - the same rules as on saving (Reactive_Chat_Options).
	function hostOk( url, scheme ) {
		var u;
		if ( /[\x00-\x20\x7F"'<>\\]/.test( url ) || url.length > 300 ) {
			return false;
		}
		try {
			u = new URL( url );
		} catch ( e ) {
			return false;
		}
		var host = u.hostname.toLowerCase();
		return u.protocol === scheme + ':' && ! u.username && ! u.password && ! u.search && ! u.hash &&
			( 'reactive.chat' === host || /\.reactive\.chat$/.test( host ) );
	}
	var checks = {
		'rc-site-key': function ( v ) {
			return /^[A-Za-z0-9_-]{8,64}$/.test( v ) ? '' : texts.badKey;
		},
		'rc-project-id': function ( v ) {
			return /^[1-9][0-9]{0,17}$/.test( v ) ? '' : texts.badProject;
		},
		'rc-cdn-base': function ( v ) {
			return hostOk( v, 'https' ) ? '' : fmt( texts.badUrl, 'https' );
		},
		'rc-base-url': function ( v ) {
			return hostOk( v, 'https' ) ? '' : fmt( texts.badUrl, 'https' );
		},
		'rc-ws-url': function ( v ) {
			return hostOk( v, 'wss' ) ? '' : fmt( texts.badUrl, 'wss' );
		},
		'rc-secret-ident': function ( v ) {
			return /^[\x21-\x7E]{16,256}$/.test( v ) ? '' : texts.badSecret;
		},
		'rc-secret-endpoint': function ( v ) {
			if ( ! /^[\x21-\x7E]{16,256}$/.test( v ) ) {
				return texts.badSecret;
			}
			return 0 === v.indexOf( 'rckd_' ) ? '' : '~' + texts.noRckd;
		},
		'rc-secret-api_key': function ( v ) {
			return /^[\x21-\x7E]{16,256}$/.test( v ) ? '' : texts.badSecret;
		},
	};
	Object.keys( checks ).forEach( function ( id ) {
		var input = d.getElementById( id );
		if ( ! input ) {
			return;
		}
		var note = d.createElement( 'p' );
		note.className = 'rc-check';
		note.id = id + '-check';
		note.hidden = true;
		note.setAttribute( 'aria-live', 'polite' );
		var anchor = input.closest( '.rc-secret' ) || input;
		anchor.parentNode.insertBefore( note, anchor.nextSibling );
		input.setAttribute( 'aria-describedby', ( ( input.getAttribute( 'aria-describedby' ) || '' ) + ' ' + note.id ).trim() );
		var run = function () {
			var v = input.value.trim();
			if ( '' === v ) {
				note.hidden = true;
				note.textContent = '';
				input.removeAttribute( 'aria-invalid' );
				input.classList.remove( 'rc-invalid', 'rc-valid' );
				return;
			}
			var msg = checks[ id ]( v );
			var soft = 0 === msg.indexOf( '~' );
			note.hidden = false;
			note.className = 'rc-check ' + ( '' === msg ? 'rc-check-ok' : ( soft ? 'rc-check-warn' : 'rc-check-bad' ) );
			note.textContent = '' === msg ? texts.ok : msg.replace( /^~/, '' );
			input.setAttribute( 'aria-invalid', '' !== msg && ! soft ? 'true' : 'false' );
			input.classList.toggle( 'rc-invalid', '' !== msg && ! soft );
			input.classList.toggle( 'rc-valid', '' === msg );
		};
		input.addEventListener( 'input', run );
		run();
	} );

	// Confirmation dialog of the plugin (no browser dialogs): role="dialog",
	// focus stays inside, Esc cancels, Enter on a button confirms, focus goes
	// back to the button that opened it.
	var box = null;
	var onYes = null;
	var opener = null;
	function closeBox() {
		if ( ! box ) {
			return;
		}
		box.hidden = true;
		onYes = null;
		if ( opener && opener.focus ) {
			opener.focus();
		}
	}
	function ask( text, yesLabel, from, yes ) {
		if ( ! box ) {
			box = d.createElement( 'div' );
			box.className = 'rc-modal';
			box.hidden = true;
			box.innerHTML = '<div class="rc-modal-backdrop"></div><div class="rc-modal-box" role="dialog" aria-modal="true" aria-labelledby="rc-modal-text"><span class="dashicons dashicons-warning" aria-hidden="true"></span><p id="rc-modal-text"></p><div class="rc-modal-buttons"><button type="button" class="button rc-modal-no"></button><button type="button" class="button button-primary rc-modal-yes"></button></div></div>';
			d.body.appendChild( box );
			var no = box.querySelector( '.rc-modal-no' );
			var yesButton = box.querySelector( '.rc-modal-yes' );
			no.textContent = texts.cancel;
			box.querySelector( '.rc-modal-backdrop' ).addEventListener( 'click', closeBox );
			no.addEventListener( 'click', closeBox );
			yesButton.addEventListener( 'click', function () {
				var fn = onYes;
				closeBox();
				if ( fn ) {
					fn();
				}
			} );
			box.addEventListener( 'keydown', function ( event ) {
				if ( 'Escape' === event.key ) {
					event.preventDefault();
					closeBox();
				} else if ( 'Tab' === event.key ) {
					var order = [ no, yesButton ];
					var at = order.indexOf( d.activeElement );
					if ( event.shiftKey && at <= 0 ) {
						event.preventDefault();
						yesButton.focus();
					} else if ( ! event.shiftKey && 1 === at ) {
						event.preventDefault();
						no.focus();
					}
				}
			} );
		}
		opener = from;
		onYes = yes;
		box.querySelector( '#rc-modal-text' ).textContent = text;
		box.querySelector( '.rc-modal-yes' ).textContent = yesLabel;
		box.hidden = false;
		box.querySelector( '.rc-modal-yes' ).focus();
	}
}( document ) );
