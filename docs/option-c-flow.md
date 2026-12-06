# Option C — Progressive Registration State Flow

```text
Visitor lands on Padi Pad
        |
        v
Choose Reader / Writer / Both
        |
        v
Enter email + optional marketing opt-in
        |
        v
POST /api/waitlist/start
  - normalize email
  - rate limit
  - keep referral code/UTM attribution
  - issue six-digit code
  - send via Resend
        |
        v
Enter code
        |
        v
POST /api/waitlist/verify
  - verify keyed code hash + expiry + attempts
  - create/find verified WaitlistMember
  - create initial ReaderProfile/WriterProfile shells as appropriate
  - qualify eligible referral exactly once
  - compute 5 / 10 / 20 award milestones idempotently
  - issue short-lived member session
        |
        v
SUCCESS: “You're on the Padi Pad waitlist”
        |
        +------------------------------+
        |                              |
        v                              v
Complete profile now             Do it later
        |                              |
        v                              v
Save shared name/country        Welcome email includes secure
and reader/writer details       profile-completion link
        |                              |
        +--------------+---------------+
                       |
                       v
             Profile remains editable
             with verified email access
```

## Existing email behaviour

- Pending/unverified email: rotate the code and continue the existing pending registration; do not create a duplicate member.
- Existing verified email: send a generic message that does not reveal whether the address is registered. After the code is verified, show the existing member's state and let them complete or update their profile.
- Existing email that unsubscribed: preserve the member; keep marketing consent off unless they actively opt in again.
- Existing member using a referral URL: do not issue a referral reward for an existing member.
