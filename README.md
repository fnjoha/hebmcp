# HEB MCP Server

An [MCP](https://modelcontextprotocol.io/) server that lets AI assistants search HEB products and add items to your cart.

## Features

- **searchItems** - Search for products by keyword, returns product details including prices and availability
- **addToCart** - Add items to your HEB cart for curbside pickup or delivery

## Prerequisites

- Node.js 18+
- An HEB account with curbside/delivery enabled
- A browser with HEB cookies (you need to be logged in)

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create your config

```bash
cp .env.example .env
```

### 3. Get your Store ID

1. Go to [heb.com](https://www.heb.com) and log in
2. Click on your store location in the header
3. The store ID is in the URL when viewing store details, or you can find it in the network tab when selecting a store

Add it to your `.env`:
```
HEB_STORE_ID=123
```

### 4. Export your cookies

The server needs your browser cookies to authenticate with HEB. Export them as a TSV file with these columns:

```
name	value	domain	path	expires
```

**Option A: Browser Extension (easiest)**

Use a cookie export extension like [Cookie-Editor](https://cookie-editor.com/) or [EditThisCookie](https://www.editthiscookie.com/):
1. Go to heb.com while logged in
2. Open the extension and export cookies
3. Save as `cookies.tsv` in the project root

**Option B: Chrome DevTools**

1. Go to heb.com while logged in
2. Open DevTools (F12) → Application → Cookies → www.heb.com
3. Copy the cookies into a TSV file with the format above

The key cookies needed are `sat`, `JSESSIONID`, and the Incapsula/security cookies.

### 5. Run the server

```bash
./start.sh
```

Or manually:
```bash
export HEB_STORE_ID=123
export HEB_SHOPPING_CONTEXT=CURBSIDE_PICKUP
export HEB_COOKIE_TSV="$(cat cookies.tsv)"
npm run dev
```

## Using with Claude Desktop

Add to your Claude Desktop config (`~/Library/Application Support/Claude/claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "heb": {
      "command": "/path/to/heb/start.sh"
    }
  }
}
```

## Security

- **Never commit `cookies.tsv` or `.env`** - they contain your session credentials
- Cookies expire periodically - you'll need to re-export them when they do
- The server only makes requests to `heb.com/graphql`

## Development

```bash
npm test        # Run tests
npm run build   # Build TypeScript
```
