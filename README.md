# Yummy Snacks

A static, responsive bakery ordering site. It uses plain HTML, CSS and JavaScript with no build step or runtime dependencies.

## Run locally

Serve the repository root with any static file server, then open its `index.html`. For example:

```powershell
python -m http.server 8000
```

The site will be available at `http://localhost:8000`. Cart contents are saved in the browser's local storage.

## Ordering and pricing

Customers choose products and quantities, then send their contact and delivery details through WhatsApp. The website does not display or calculate prices, collect payments, or confirm orders. The team checks availability, replies on WhatsApp with the final prices and amount, and waits for the customer's agreement before confirming or requesting payment.

The checkout notice reads: “Prices are confirmed after your order is received. Our team will contact you on WhatsApp to confirm product availability and the final amount before payment.”

## Images and credits

Food photography is stored locally in `assets/images/`; the only remaining SVG there is the site favicon. Keep paths relative so they work on GitHub Pages project sites as well as custom domains.

- Meat pies: [Hajjare, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:A_Northern_Nigeria_snacks_called_meat_pie_21.jpg), licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The image is used unchanged.
- Doughnuts: Syed F. Hashemi, [Unsplash photo](https://images.unsplash.com/photo-1673411979921-7991e4c44f05).
- Milky doughnut: Z Graphica, [Unsplash photo](https://images.unsplash.com/photo-1630150275481-fdd323506564).
- Cake: David Holifield, [Unsplash photo](https://images.unsplash.com/photo-1604413191066-4dd20bedf486).
- Puff-puff: Keesha's Kitchen, [Unsplash photo](https://images.unsplash.com/photo-1664993085274-80c6ba725ccc); see also [Keesha's Kitchen](https://keeshaskitchen.com/).
- Bakery display: Kirsten Drew, [Unsplash photo](https://images.unsplash.com/photo-1534432182912-63863115e106).

Unsplash images are used under the [Unsplash License](https://unsplash.com/license).

The home-page carousel advances every 4.5 seconds and includes previous/next, slide selection, pause/resume, hover/focus pause, and touch swipe controls.

## GitHub Pages

Publish the repository root from the `main` branch. No build command or dependency installation is required. Checkout opens WhatsApp with a prefilled order for `+234 810 352 2863`; the customer must review and send the message in WhatsApp.
