const fs = require('fs');
let c = fs.readFileSync('E:/pxp/docs/ai-feedback.md', 'utf8');
const exactEntry = `## 2026-09-09: Missing Spec Reconstruction Pattern

### [Storefront Build] - Missing Spec Reconstruction Pattern
- **Issue:** A required specification file (\`storefront.md\`, following \`accounts.md\`) was missing from \`docs/specs/\` and had to be reconstructed from context rather than read directly.
- **Root Cause:** Session began before the spec file was committed and pushed to the repository.
- **Correction / Rule:** Always verify that required reading files exist at session kickoff (\`ls docs/specs/\`). If a spec file is missing, flag it immediately and pause rather than silently generating an ad-hoc spec.
- **Secondary Note:** Ensure files written on Windows hosts are explicitly UTF-8 encoded to prevent multi-byte characters (em-dash, bullet, rupee symbols) from failing Rolldown/Vite builds.

`;

// Remove previous attempt if present
c = c.replace(/## 2026-09-09: Missing Spec Reconstruction Pattern[\s\S]*?### \[Storefront Build\] - Missing Spec Reconstruction Pattern[\s\S]*?- \*\*Secondary Note:\*\*.*?\n\n/, '');

// Prepend exact entry
c = c.replace('## Entries (newest first)\n\n', '## Entries (newest first)\n\n' + exactEntry);
fs.writeFileSync('E:/pxp/docs/ai-feedback.md', c, 'utf8');
console.log('Successfully written exact entry to ai-feedback.md');
