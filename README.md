# Wishlist Total

A [Millennium](https://steambrew.app/) plugin that shows how much it would cost to buy your entire Steam wishlist.

On your wishlist page, a panel shows:

- **Games and DLCs**: total price, how many items are on sale and how much you save.
- **Other items**: anything that is not a game or DLC (for example, hardware), listed separately by name.
- **Grand total**: everything combined.

Amounts are shown in the store's currency, using the current prices including discounts. Items with no price in your region (free, unreleased or not sold there) are left out of the total and counted separately.

## How it works

- Your wishlist is read from your logged-in session in the Steam store.
- Prices come from the Steam store API for your region.
- Each item's type (game, DLC, hardware) is looked up once and cached locally.
- Each amount is placed in its own element, in the same format as the store, so other plugins that convert prices can process it.

## Settings

None. Open your wishlist in the Steam store and the panel appears in the bottom right corner. Use ↻ to recalculate or ✕ to close it.

## Build from source

```bash
bun install
bun run build
```

`starlight` finds your Millennium installation and installs the plugin there.

## AI disclosure

This plugin was developed with the help of Claude (Anthropic).

## License

[MIT](LICENSE)
