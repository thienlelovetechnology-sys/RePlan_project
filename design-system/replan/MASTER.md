# RePlan global design system

## Modern Academic Learning Workspace

UI/UX Pro Max returned Swiss Modernism 2.0 for the academic productivity workspace query and Flat Design for the student productivity query. RePlan applies the modular grid, a clear reading hierarchy, and calm surfaces. The application uses Inter for Vietnamese and English.

The Today view prioritizes the next study action, schedule, and due work. The course library groups progress and upcoming study by course. Document tools keep sources visible next to the active task. Recall tools present one prompt at a time and reveal the answer on request.

References [StudySmarter](https://www.studysmarter.co.uk/) · [NotebookLM](https://notebooklm.google.com/) · [Classroom Help](https://support.google.com/edu/classroom/answer/6020284?hl=en) · [Quizlet Help](https://help.quizlet.com/hc/en-us/articles/360030986971-Studying-with-Learn)

## Global tokens

| Role | Light | Dark |
| --- | --- | --- |
| Canvas | #F6F7FB | #191B20 |
| Surface | #FFFFFF | #22252C |
| Primary | #4F5FA8 | #AAB7EE |
| Active | #E9ECF8 | #303951 |
| Text | #252936 | #E3E5EB |
| Secondary | #5F6878 | #A4AAB7 |
| Divider | #E2E5EB | #363A44 |
| Control outline | #81899B | #788195 |

Use 14–16 px body text, 24–30 px page titles and Inter weights 400–600. Use the 4 px spacing scale and 6, 10 and 12 px component corners. Use semantic tokens for success, warning and error. Course colors identify courses and source data, with accompanying text.

Light is the default. The app applies the saved theme at the document root. Existing Defense Lab preferences migrate when no global preference exists. The sidebar is 212 px on desktop and collapses to 72 px. Mobile displays the same navigation across the top.

## Component conventions

- Use shared button, field, card, tab group, badge and progress styles. Form controls retain native keyboard semantics. Legacy Tailwind color utilities resolve to the global tokens while existing feature views are migrated.
- Use the shared modal surface with existing focus restoration and Escape handling. A dark scrim is separate from the canvas color.
- Keep labels visible or provide accessible names for icon actions. The collapsed sidebar shows tooltips on hover and keyboard focus.
- Keep hover and focus states visible in both themes. Respect reduced-motion preferences.
- Use the shared breadcrumb and theme action on every page. Feature-specific layout belongs in the feature stylesheet and uses the same tokens.

Implementation [designTokens.css](../../src/designTokens.css) · [index.css](../../src/index.css)
