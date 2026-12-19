# ShiftBridge MVP spec

This spec is for the ShiftBridge team. It defines what the Vibeathon prototype does, what it simulates, and what it leaves out.

## Goal

Present one story on one laptop: a nurse publishes availability, a skilled nursing facility finds the nurse with AI matching, and both accounts show the same confirmed shift.

## Demo cast

| Account | Who | Starting state |
| --- | --- | --- |
| Nurse | Maya Thompson, RN | No profile. The account opens on the sign-up wizard. |
| Facility | Cedar Grove Skilled Nursing, Phoenix | Verified and subscribed, with past and upcoming shifts. |
| Admin | ShiftBridge operations | One nurse application, one employer application, and open reports to review. |

The nurse pool also contains fictional nurses with stock portraits.

## Demo script

1. As the nurse, select **Fill demo data**, and go through the wizard: basics, credentials, rate, and availability.
2. Confirm the rate range of $40-$55 and tomorrow's availability from 7 AM to 7 PM, and then publish the profile.
3. Switch to the facility account.
4. Enter the staffing request in the assistant: "I need an RN with at least three years of geriatric experience tomorrow from 7 AM to 7 PM within 15 miles for under $55 an hour."
5. Review the ranked nurses and their match percentages.
6. Open Maya's profile, review the credentials, and send an offer of $50 an hour.
7. Switch to the nurse account. A notification shows a 12-hour shift worth $600.
8. Accept the offer, and complete four onboarding steps.
9. Show the confirmed shift on the nurse dashboard, and then on the facility dashboard.

**Reset demo** restores the starting state for another run.

## Features by account

### Nurse

- Sign-up wizard with a photo, biography, credentials, specialties, rate range, and travel radius.
- Availability calendar with hours for each date, and an **Available now** toggle.
- Offers to accept or decline, onboarding, and upcoming and completed shifts.
- Profile with a verified badge, work history, and reviews.

Nurses can't browse shifts, other nurses, or facilities.

### Facility

- Coverage dashboard for each week: shifts needed, filled, awaiting a reply, and open, with nurses booked and booked cost.
- A warning for the next shift that has no nurse, with the number of available nurses.
- Staffing schedule by license and day. The facility can add shifts and change how many nurses each shift needs.
- Desktop and phone layouts, with a switch on large screens.
- Staffing assistant that turns a typed request into editable filters.
- Nurse directory with filters, match percentages, and the reason for each score.
- Offers, urgent requests, saved nurses, and shift management.
- Reviews after completed shifts.
- Coverage protection on the dashboard: credential monitoring, backup coverage for no-shows, and access to the whole pool. These benefits are the reason to keep the subscription after the first match.

### Admin (basic)

- Platform statistics.
- Approve or reject applications, and suspend or restore accounts.
- Resolve no-show and cancellation reports.

## Rules

- **Offer states**: an offer goes from pending to accepted, to confirmed after onboarding, and then to completed. An offer can also be declined, canceled, or marked as a no-show.
- **Coverage**: an offer counts toward a shift when the date, hours, and license match. A shift is filled after the nurse finishes onboarding. If the nurse declines or cancels, the shift opens again.
- **Offer value**: the rate multiplied by the shift hours.
- **Double booking**: a nurse can't accept a shift that overlaps an accepted or confirmed shift.
- **Messaging**: a chat opens only after the facility sends that nurse an offer. The nurse can reply before accepting.
- **Visibility**: only verified nurses appear in the directory.
- **Matching**: the score is a weighted average of only the criteria in the request.

| Criterion | Weight |
| --- | --- |
| Availability | 30 |
| Credentials | 20 |
| Experience | 20 |
| Location | 15 |
| Rate | 15 |
| Urgent availability, if requested | 15 |
| Minimum rating, if requested | 10 |

Nurses who meet every criterion appear first. Nurses who miss a criterion appear separately, with the reason.

## What's simulated

- **Staffing assistant**: a local rule-based parser, not a language model.
- **Credential assistant**: checks that files are attached and that expiration dates are valid. It doesn't read the files or contact a licensing board.
- **Verification, subscription, and onboarding**: no external service is involved.

If judges ask, say that these features are simulated.

## Technical design

- React, Vite, TypeScript, and Tailwind, running on localhost with no backend.
- One shared state object in browser storage. All three accounts read and write it, so changes appear in every account.
- Mobile layout on phones. On larger screens, an account switcher, a phone frame for nurses and admins, and a choice of phone or desktop for facilities.
- Fonts and photos stored locally, so the demo works without a network connection.

## Out of scope

- Payments, clock-in, permanent recruitment, and real authentication.
- Facility sign-up. The demo facility starts as verified, and the admin account shows how an employer application is approved.
- AI review summaries, resume-based profiles, rate suggestions, and demand predictions.

## Confirmed decisions

- Facility sign-up stays out of the MVP.
- The demo uses Maya Thompson, Cedar Grove, and Phoenix.
- The matching weights stay as listed in the Rules section.
