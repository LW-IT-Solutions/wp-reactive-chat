=== reactive.chat for WooCommerce ===
Contributors: lwitsolutions
Tags: live chat, ai chatbot, woocommerce, customer support, order status
Requires at least: 6.5
Tested up to: 7.1
Requires PHP: 7.4
Requires Plugins: woocommerce
Stable tag: 1.2.2
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Live chat with an AI assistant for WooCommerce. Answers "Where is my order?" for signed-in customers with their own orders.

== Description ==

reactive.chat is a live chat with an AI assistant and human agents. This plugin connects it to your WooCommerce shop:

* **Chat widget in your shop.** Paste the site key of your reactive.chat project and the chat appears on every page. Position, colour scheme, a hidden chat button for your own links and an option to keep the chat off the checkout page are set right here.
* **Recognises signed-in customers.** With the identity secret of your project, the plugin signs the WordPress user ID of every signed-in user on every page view of the shop (valid for one hour) - customers, and also shop staff who visit the shop while signed in. The secret is not printed in the page.
* **Order questions answered from your shop.** "Where is my parcel?", "Has my invoice been paid?", "What was in my last order?" - the assistant answers with the orders of the signed-in customer who is asking, and with nobody else's.
* **You decide every field.** Order number, date, status, total, product names and quantities, carrier, tracking number, shipping status, invoice number and payment status. City and postcode only if you switch them on. Names, street addresses, phone numbers, payment data, customer notes and line item meta are never part of the order data this plugin sends. The e-mail address of a signed-in customer is sent to reactive.chat only if a developer enables the filter `reactive_chat_ident_email` (see below).
* **Consent built in.** Either the widget asks your consent platform itself (IAB TCF v2 or consented.eu), or the plugin loads it only after consent - through the consent source you choose: the WP Consent API, an IAB TCF v2 platform or a JavaScript signal of your site.
* **Private pages stay private.** With the setting "Private pages" (on by default) the assistant does not read the page text on the cart, checkout, My Account and order confirmation pages.
* **Status and tests.** The settings page shows what works and what is missing, tests the customer data endpoint with a signed request and checks the API key.

= Two ways to get order data into the chat =

* **On request (recommended):** reactive.chat calls a signed endpoint of your shop for each question. The plugin does not push order data to reactive.chat in this mode.
* **Import:** your shop pushes the latest ten orders of a customer to reactive.chat whenever an order changes, in the background through the WooCommerce Action Scheduler. According to reactive.chat, imported data is stored encrypted and deleted after 90 days at the latest.

Order data in the chat requires a paid plan at reactive.chat. The chat widget itself works with every plan.

= How order data is protected =

* reactive.chat asks the endpoint only for a visitor whose user ID this shop has signed (HMAC with the identity secret, with an expiry time). reactive.chat checks this signature on its servers; the endpoint itself trusts the user ID in a request signed with the endpoint secret.
* Every request to the endpoint is signed with the endpoint secret, valid for five minutes and accepted only once. Only the signed request body is read; URL parameters and a logged-in WordPress session play no role.
* Orders are read with `wc_get_orders()` for exactly that customer and checked once more against the customer ID. Guest orders are not returned. An order number from the chat is only a filter within the customer's own orders.
* Every answer is built field by field from a fixed list (allow list). Data that other plugins store in order meta is not sent unless it matches a field of this list.

= For developers =

* `reactive_chat_load_widget` (bool) - load the widget on this request? For example to follow a server-side consent decision.
* `reactive_chat_is_private_page` (bool) - pages on which the assistant must not read the page text.
* `reactive_chat_loader_attributes` (array) - further `data-rc-*` attributes for the loader tag (see the script tag reference).
* `reactive_chat_order_raw` (array, WC_Order) - add data of a tracking or invoice plugin; the result still runs through the allow list.
* `reactive_chat_ident_ttl` (int) - lifetime of the signed identity in seconds (default 3600, at most 86400).
* `reactive_chat_ident_email` (bool) - also sign the customer's e-mail address (needed for appointment booking). Off by default.
* JavaScript: `window.reactiveChatConsent( true )` or `( false )` in the consent mode "Only after consent" with the consent source "JavaScript signal from your site" (with the other sources the signal is not available). Only `true` counts as consent. A withdrawal closes the chat on the current page; renewed consent applies from the next page view.

Supported out of the box: WooCommerce Shipment Tracking, Advanced Shipment Tracking, Germanized (shipments, invoices), PDF Invoices & Packing Slips for WooCommerce. Compatible with High-Performance Order Storage (HPOS) and the Cart and Checkout blocks.

== External services ==

This plugin connects your shop to **reactive.chat**, a chat service operated by LW IT Solutions, Lukas Wójcik. It talks only to reactive.chat and its subdomains: the addresses under Advanced accept only https and wss addresses on reactive.chat or one of its subdomains, and any other value is not used. Without a site key no widget is loaded, so visitors' browsers do not contact reactive.chat. Your shop itself contacts reactive.chat only as described under 3.

**1. Chat widget (visitors' browsers)**

* What: the widget script `loader.js` and the chat core are loaded from `https://cdn.reactive.chat`. The chat itself runs over a WebSocket connection to `wss://ws.reactive.chat` (fallback over HTTPS to `https://ws.reactive.chat` when a network blocks WebSockets). If you set other reactive.chat addresses under Advanced, those are used instead.
* When: on every page of the shop once a site key is set. In the consent mode "Only after consent" only after the chosen consent source reports consent (with an IAB TCF v2 platform also when it reports that the GDPR does not apply to the visitor). Not on the checkout page if you choose so.
* Data: the visitor's IP address and browser data (as with every web request), the site key, the address of the page, messages the visitor writes, and - unless switched off - the visible text of the page so the assistant can answer questions about it (not on cart, checkout, My Account and order confirmation pages if "Private pages" is on). For signed-in users (customers, and shop staff visiting the shop) and only with an identity secret: the WordPress user ID with a signature and an expiry time; the e-mail address only if a developer switches it on with the filter `reactive_chat_ident_email`.

**2. Customer data endpoint (reactive.chat servers -> your shop)**

* What: reactive.chat sends signed POST requests to `/wp-json/reactive-chat/v1/kundendaten` of your shop. The plugin answers only requests with a valid signature.
* When: only in the modes "On request" or "Both", when a confirmed customer asks about orders, and when you press the test button in your reactive.chat project.
* Data sent back to reactive.chat: the fields you switched on for the orders of that one customer (see above).

**3. Import API (your shop -> reactive.chat)**

* What: `PUT` and `DELETE` requests to `https://reactive.chat/v1/kundendaten/{user ID}` (with `?project_id=` and the number if you enter a project ID) with your API key; `GET https://reactive.chat/v1/me` when you press "Check API key". If you set another reactive.chat address under Advanced, it is used instead of `https://reactive.chat`.
* When: `PUT` only in the modes "Import" or "Both" with a saved API key: in the background after an order is created, changed, trashed, restored, moved to another customer or deleted, and when you press "Transfer all customers now". `DELETE` in every mode as long as an API key is saved, but only for a user whose orders this shop has transferred before: when that WordPress user is deleted (on a multisite network also when the user is deleted in the network admin, if this plugin is loaded there, that is active on the main site or network-wide) or a personal data erasure request for them is processed. `GET /v1/me` only when you press "Check API key".
* Data: the WordPress user ID and the switched-on fields of that customer's latest ten orders (PUT), only the user ID (DELETE); the API key goes with every request as `Authorization` and `X-Api-Key` header. The key check sends only the API key.

Service links: [Terms of Service](https://reactive.chat/en/p/terms-of-service), [Privacy Policy](https://reactive.chat/en/p/privacy-policy), [Data Processing Agreement](https://reactive.chat/en/p/data-processing-agreement), [Imprint](https://reactive.chat/en/p/imprint).

== Installation ==

1. Install and activate WooCommerce and this plugin.
2. Create a project for your shop in your [reactive.chat account](https://reactive.chat/en/app) and copy its site key (Project > Installation).
3. Go to **WooCommerce > reactive.chat**, paste the site key and save. The chat now appears in your shop.
4. Optional - signed-in customers: create an identity secret in your project (Project > Identity) and paste it into "Identity secret".
5. Optional - order data: choose the mode "On request", copy the endpoint address into your project (Project > Customer data), create the endpoint secret there and paste it here. Press "Test endpoint", then the test button in your project.
6. Choose how consent is handled under "Privacy and consent" and add the suggested text from Settings > Privacy > Policy guide to your privacy policy.

The customer data endpoint must be reachable via https on port 443 without redirects.

= How to use =

All settings are on one page: **WooCommerce > reactive.chat**.

1. The card **Getting started** lists the setup steps and which of them are done. **Status** shows what works and what is missing.
2. **Chat widget:** paste the **Site key** and choose **Position**, **Colour scheme**, whether to hide the chat button and whether to load the chat on the checkout page. Click **Save changes**. Open any page of your shop: the chat button appears.
3. **Privacy and consent:** under **Loading the widget** choose **Automatic** or **Only after consent**; for the second, choose the **Consent source** (and for the WP Consent API the **Consent category**). Keep **Private pages** switched on so that the page text of cart, checkout and My Account is not shared.
4. **Signed-in customers:** paste the **Identity secret** from your reactive.chat project and save.
5. **Order data in the chat:** choose the **Mode**. For "On request", copy the **Endpoint address** into your reactive.chat project, paste the **Endpoint secret** here, save and click **Test endpoint** under Status. For "Import" or "Both", paste an **API key**, click **Check API key** and, under Import, **Transfer all customers now**. Under **Fields that may leave this shop** switch on or off the order fields.
6. Ask a question in the chat while signed in as a customer with an order, for example "Where is my order?". The assistant answers with the switched-on fields of that customer's orders.

== Frequently Asked Questions ==

= Do I need a reactive.chat account? =

Yes. The plugin connects your shop to the reactive.chat service. The chat widget works with every plan; order data in the chat needs a paid plan.

= Can a visitor see someone else's order by typing its number? =

No. reactive.chat asks your shop only for the user ID your shop has signed for this visitor (reactive.chat checks that signature), and the endpoint answers only requests signed with your endpoint secret. A number from the chat is only a filter within the orders of the signed-in customer; someone else's number finds nothing. Guests get no order data.

= Which order data reaches the assistant? =

Only the fields switched on both in this plugin and in your reactive.chat project. Names, street addresses, e-mail addresses, phone numbers, bank and card data, dates of birth, passwords and tax or ID numbers cannot be switched on as order fields.

= Does the plugin store visitor data in WordPress? =

It stores no chat messages and no data of anonymous visitors. It stores its settings, the secrets you paste (in options that are not loaded on every page view), the result of the last transfer and test, and the IDs of recently processed requests for ten minutes (replay protection). In the import modes it also stores, for each customer whose orders were transferred, the time of the first successful transfer as a user option (so that a deletion is only sent for such customers); the background jobs of the WooCommerce Action Scheduler carry the user ID, and WooCommerce keeps finished jobs for its usual retention period (30 days by default); failed transfers are written to the WooCommerce log without the user ID. Uninstalling removes the settings, secrets, user options and pending jobs.

= How do I load the chat only after consent? =

Under "Privacy and consent" choose "Only after consent" and the consent source: the WP Consent API (supported by many consent plugins), an IAB TCF v2 platform (purpose 1), or your own JavaScript signal `window.reactiveChatConsent( true )`. Until the chosen source reports consent no request goes to reactive.chat. With an IAB TCF v2 platform the widget also loads when the platform reports that the GDPR does not apply to the visitor.

= The endpoint test fails. What now? =

The message says why: the address redirects (check https and www in Settings > General), a security plugin or proxy strips the X-RC-Zeit and X-RC-Signatur headers, or the REST API is disabled. If only the loopback request fails, your host may block requests to itself; use the test button in your reactive.chat project.

= Does it work with HPOS and the block checkout? =

Yes. Orders are read only through the WooCommerce order API, and the plugin adds nothing to cart or checkout.

= What happens to imported data when I uninstall the plugin? =

Deactivating the plugin removes its pending jobs; uninstalling also removes its settings and user options. According to reactive.chat, imported order data expires there after 90 days at the latest; you can empty it at once in your reactive.chat project.

== Screenshots ==

1. Status overview with endpoint test and API key check.
2. Chat widget settings and consent options.
3. Order data: mode, endpoint address and field selection.
4. The chat widget in the shop.

== Changelog ==

= 1.2.2 =
* Readme: a "How to use" section, neutral wording and Tested up to 7.1.
* Multisite: deleting a user in the network admin also removes their imported data at reactive.chat.
* Customer data endpoint: a missing or malformed nonce returns 400 "Missing or invalid nonce." instead of 409.
* Help text: names, addresses, phone numbers, payment data and customer notes are described as never part of the order data the plugin sends.

= 1.2.1 =
* Status: the order import line ends with a full stop before the workspace name, and an error code is shown in brackets.
* Getting started: a step that is set up but has a problem in the status no longer counts as done; the card points to the status instead of showing "4 of 4 steps done".
* Example order: the values of a card line up in one column.
* Checkbox labels wrap with a hanging indent next to the box.
* Order data: the mode names are short enough for phones; the help text below explains the modes.
* Saved secrets: the placeholder uses the normal font and fits on phones.
* Help texts mark window.reactiveChatConsent( true ) and the permission kundendaten:schreiben as code, without a line break inside.
* Privacy and consent: in "What happens on a visit" the arrow to the outcomes starts below the last step shown.
* Texts use a dash instead of a hyphen between two parts of a sentence.

= 1.2.0 =
* Order data: an example order shows which values reach the assistant and which stay in the shop, and follows the field selection as it changes (made-up values, no order of the shop is read).
* Privacy and consent: a diagram of what happens on a visit, for "Automatic" and "Only after consent", with the chosen consent source.
* The chat button preview also shows a fixed bar at the bottom edge (the button moves above it when that option is on) and the checkout page.
* Site key, secrets, project ID and the service addresses are checked while typing, with the same rules as on saving.
* The save bar names the sections with unsaved changes as links; "Discard changes" restores the loaded values after a confirmation in the plugin's own dialog.
* Select fields no longer put their arrow right next to the text.
* No change to what is sent, stored or loaded.

= 1.1.0 =
* The status box counts what works and what needs attention, shows the state of each row as a badge and draws the data flows between visitors' browsers, this shop and reactive.chat with their current state.
* The section navigation stays in view and marks the section on screen.
* A small preview of the shop page shows where the chat button appears, in which colour scheme, or that it is hidden.
* Order fields are grouped (order, items, shipping, invoice) with a counter of the fields that may leave the shop.
* Typed secrets can be shown before saving; saved secrets are still never shown. The consent mode choices are cards.
* Once a setting is changed, the save bar stays at the bottom of the screen and notes the unsaved changes; test and transfer buttons show that they are working.
* "Getting started" shows a progress ring and ticks done steps.
* No change to what is sent, stored or loaded.

= 1.0.1 =
* Readme and settings texts describe exactly what is sent, to which host and when.
* The service addresses under Advanced accept only reactive.chat and its subdomains.
* A deletion request is only sent for customers whose orders were transferred before.
* The JavaScript consent signal works only with the consent source "JavaScript signal"; an event without a value no longer counts as consent.
* The setting "Private pages" now takes effect.
* Input, request bodies, data of other plugins and service answers are sanitized where they are read.
* Deactivation removes pending jobs; uninstall covers all sites of a network.

= 1.0.0 =
* First public release: chat widget, signed identity of signed-in customers, signed customer data endpoint, import through the Action Scheduler, field selection, consent modes (WP Consent API, IAB TCF v2, JavaScript signal), private pages, status overview with endpoint test and API key check, privacy policy text, personal data eraser, HPOS and Cart/Checkout blocks compatibility.

== Upgrade Notice ==

= 1.2.2 =
Clearer readme, a clearer endpoint error for a missing nonce, and on multisite the imported data is also removed when a user is deleted in the network admin.

= 1.2.1 =
Small display fixes on the settings page: status line, getting started steps, example order, checkbox labels and phone layout. No change to what is sent.

= 1.2.0 =
Example of the order data the assistant receives, consent diagram, extended chat button preview, checks while typing.

= 1.1.0 =
Clearer settings page: status overview with data flows, chat button preview, grouped order fields.

= 1.0.1 =
Exact privacy texts, service addresses limited to reactive.chat, stricter consent signal.

= 1.0.0 =
First public release.
