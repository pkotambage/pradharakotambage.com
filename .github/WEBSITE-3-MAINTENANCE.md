# Website 3.0 maintenance and release checklist

The shared navy / gold / warm ivory visual identity is defined in `assets/css/website-v3.css`. The knowledge hubs and professional pages use `assets/css/knowledge-v3.css`; long-form articles use `assets/css/article.css`. Mediation-specific styles are in `mediation/assets/mediation-v3.css`. Keep future layout refinements in shared styles, rather than duplicating them on individual pages. Do not change established URLs merely for visual reasons.

## Before release

1. Run `python .github/scripts/check_site.py` from a complete repository checkout (Python 3.9+). Resolve errors and assess warnings. The script checks static files, URL fragments, canonical URLs, page language, IDs and reciprocal language metadata; it does not replace browser testing.
2. Review the homepage, legal library, representative English/Sinhala articles, all mediation tabs, professional pages and policy pages on desktop and narrow screens.
3. Exercise the bilingual article search, navigation dropdowns, language switches, mobile menus, SME slideshow/print, assessment, checklist, downloads and optional analytics consent.
4. Check keyboard navigation, focus visibility, zoom, contrast and browser console errors. Verify external links and measured loading performance separately.
5. Preserve current legal content, document versions, analytics settings, canonical URLs and the rollback branch. Deploy only after approval and repeat smoke tests on production.

## Future content

Publish English and Sinhala equivalents together when available. Do not label an English document as a Sinhala translation. For future SME presentations, populate the reserved `sme-presentation-resources` section in both language pages, remove its hidden attribute once the approved files exist, label language and format, and validate every download. Keep drafts and speaker notes out of the production tree. Original drafts from December 2026 are retained in the archive branch.

Review the website periodically for outdated legal references, stale external links and unnecessary layout overrides. Keep the design restrained and accessible.
