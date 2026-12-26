# NDSC homepage and campus tour

## Run locally

This is a full copy of the Next.js project. The original archive was taken from the main branch at 8b4a877. A project checkout with full Git history should receive the changes on a separate branch.

1. Use a supported Node.js release such as Node 22 LTS and run `npm ci`.
2. Copy `.env.local.example` to `.env.local` only if the checkout has no local configuration. Use the existing NDSC staging project and session configuration. Keep service credentials on the server. The upload proxy uses the existing Hostinger settings.
3. Run `node --test tests/observatory.test.cjs`, `npm run build` and `npm run start` for a production check. Use `npm run dev` while editing.
4. Open `/` and `/admin/appearance`. Sign in as an administrator to save changes. The homepage can use the built-in design when the settings store is unavailable.

## Edit the homepage

Under **Appearance → Homepage observatory**, choose one of six opening scenes and a starting campus stop. Change the motto, location, activity link label, type style, title colour, image shade, animation preference and four club figures. Use the arrows to order the nine sections. At least one must stay visible. Other appearance controls retain their existing save behaviour.

**Save design** writes the group as one JSON string in the existing `homepage_settings` table under `observatory_v1` and invalidates the homepage. The authenticated route is `/api/admin/observatory`. The table needs its existing unique key and updated_at column. No schema change is included. **Discard edits** restores the last save. **Load defaults** prepares the built-in design and requires an explicit save.

CMS images take priority over the bundled NDSC photographs. The existing activity sessions, publication, media, legacy and programme gallery endpoints are still in use. Review fallback photos and captions before publishing. Check for permission to publish photos of participants. The standalone HTML preview simulates these endpoints with local fallback content and in-memory design edits. It has no upload or account access. Other page links open the public site.

## Campus

The six 3200 × 1600 equirectangular WebP files in `public/campus` are Cycles renders from the club's local NDC_Dhaka_Campus_v3.blend project. The tour consists of fixed camera positions. Visitors can rotate and zoom at each location. **View real photo** shows a still from the club's campus footage. Angles and dates may differ. The surrounding city is approximate. The original Blender project is separate and stays out of the public directory.

| Filename | Source camera | View |
| --- | --- | --- |
| quad | 01 | Timm and Peixotto |
| arcade | 02 | Inner lawn |
| garden | 03 | Rooftop garden |
| court | 10 | Fr. Benjamin Prangon |
| canteen | 07 | Dining hall |
| aerial | 06 | Campus from above |

Run the following with Blender 5.3 and the original model in a background session. The script temporarily hides the title collection and does not save over the model.

```sh
blender -b NDC_Dhaka_Campus_v3.blend -P tools/render-campus.py -- panorama-output
ffmpeg -i panorama-output/quad.jpg -c:v libwebp -quality 88 panorama-output/quad.webp
```

Convert the remaining five images in the same way. Use the editor to upload 2:1 panoramas (JPG, PNG or WebP up to 4 MB each). A remote image host must be on the existing allowlist and provide CORS headers for WebGL. Clear the media field to restore the original image. The panorama viewer switches to a draggable strip if WebGL is unavailable.

## Science content

The space scenes are illustrative artwork. The detail panels distinguish observations, theoretical models and speculative concepts. NASA links and explanatory text are in `app/_components/home2/observations.ts`. The sourced entries in `almanac.ts` use recurring dates in Asia/Dhaka. Editors can add up to 40 more NDSC anniversaries. The .ics download includes the matching filter results across all pages. Events recur annually and leave calendar availability free.

## Verification before publishing

- At desktop and phone widths, try the scene controls, open a science question, swipe, scroll through the six stops, switch to footage and use the keyboard. Check the reduced-motion setting, with and without WebGL.
- Check the live activity list and all gallery links against staging. Check member login and registration, the executive pages, olympiads and publication links.
- Verify authenticated edits, image upload, restoration and cache refresh on staging. Keep the old settings row for rollback.
- The local handoff includes server-render checks and tests using mocked storage and authentication. A production build, a browser walkthrough and live CMS checks still need a connected environment with the project dependencies installed.
