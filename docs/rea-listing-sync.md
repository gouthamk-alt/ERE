# REA Listing Export connection

The website reads Exceptional Real Estate's REA listings through the official Listing Export API. It never sends listings back to REA. The existing Ignite XML upload remains available as a fallback.

1. In Ignite, add the **Exceptional Real Estate** integration for the Applecross agency and grant **Listing Export**. Other permissions are not required for website listing updates.
2. In the client-owned REA Partner Platform account, locate the Client ID and Client Secret issued for that integration.
3. In the Netlify site environment variables, set `REA_CLIENT_ID` and `REA_CLIENT_SECRET` as secret values with **Functions** scope for the live app. Set `REA_AGENCY_ID` to `GYTOPA`. Do not use `VITE_` prefixes or expose the values to the browser.
4. Redeploy the site. In `/admin`, open **REA listing updates**, choose **Check REA now**, review the changes, then choose **Sync reviewed changes**.
5. After the first successful sync, set `REA_AUTO_SYNC=true` for the live app and redeploy. A scheduled function then checks at the start of each hour.

The sync requires the `listing:listings:export` scope. It follows every REA results page and checks that all records belong to agency `GYTOPA`. It updates matched listing status, price and REA link; adds new residential and active commercial listings; and leaves website listings absent from the export unchanged. New off-market commercial records are skipped. It preserves existing website photos and copy on matched listings. New listing photos initially use REA-hosted image URLs. Every content change has a backup, and competing admin edits block the sync rather than being overwritten. The admin panel shows the last result and permits a fresh manual check.

If the partner account lacks credentials or the scope, request them from REA Partner Platform support. Ignite login alone does not provide an API token.
