# ShiftBridge

ShiftBridge is a mobile-first healthcare staffing prototype. Nurses publish their availability and rates, and healthcare facilities find matching nurses and send them private shift offers.

This project is a hackathon demo. It runs entirely in your browser with fictional data, and needs no backend, account, or API key.

## Before you begin

Install the following software:

- [Git](https://git-scm.com/downloads)
- [Node.js](https://nodejs.org/) 22.18 or later, or 24 or later. Node.js includes npm.

## Run the app

To run the app on your computer, follow these steps:

1. Clone the repository:

   ```sh
   git clone https://github.com/domroselli/shiftbridge.git
   ```

1. Go to the project directory:

   ```sh
   cd shiftbridge
   ```

1. Install the dependencies:

   ```sh
   npm ci
   ```

1. Start the web server:

   ```sh
   npm run dev
   ```

1. In your browser, open `http://localhost:5173`. If that port is in use, open the URL that the command prints instead.

To stop the web server, press `Control+C` in the terminal.

## Try the demo

1. Click **Create nurse profile**, and then click **Fill demo data**.
1. Go through the four sign-up screens, and then click **Publish profile**.
1. Switch to the **Cedar Grove Skilled Nursing** account.
1. Click **Use an example**, and then click **Find nurses**.
1. Open Maya Thompson's profile, click **Offer a shift**, and then click **Send offer**.
1. Switch to the **Maya Thompson** account, open the offer, and then click **Accept offer**.
1. Complete the four onboarding steps. Both accounts show the confirmed shift.

The facility account opens in a desktop layout on large screens. To change the layout, click **Phone** or **Desktop**.

To start over, click **Reset demo**. On a narrow screen, click **Switch account** to find the accounts and the reset button.

To skip sign-up and see a nurse who already has a confirmed shift, open `http://localhost:5173/?preview=shift`. This link replaces the current demo data.

The app saves its data in your browser. The data resets when the date changes.

## Open the app on a phone

To use the app on a phone that's on the same network as your computer, follow these steps:

1. Start the web server so that other devices on your network can connect:

   ```sh
   npm run dev -- --host
   ```

1. On the phone, open the `Network` URL that the command prints.

Each device keeps its own data, so changes on the phone don't appear on your computer.

## Commands

The following table lists the available commands:

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the development web server. |
| `npm test` | Tests the request parser and the matching logic. |
| `npm run build` | Checks types and builds the app into the `dist` directory. |
| `npm run preview` | Serves the built app. Run `npm run build` first. |

## What's simulated

- **Staffing assistant**: a rule-based parser and a scoring formula, not a language model.
- **Credential checks**: the app looks only at attached files, license numbers, and expiration dates. It doesn't contact a licensing board.
- **People and facilities**: all are fictional. The portraits are stock photos from [Unsplash](https://unsplash.com/).

Don't enter real personal or health information.

For more information about features, rules, and scope, see the [ShiftBridge MVP spec](SPEC.md).
