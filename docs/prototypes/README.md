# College journey presentation mock

Open `college-journey.html` in a browser. It is a standalone preview, separate from the deployed GapFinder app.

The student answers nine slides with a mix of multiple choice, checkboxes, dropdowns, and brief text. Answers remain available when navigating backward. After the final slide, the mock builds a diagram. Clicking a node explains its supporting answers; clicking a green node lets the student change a possible mitigation and see what changed.

Use **Try example answers** for a quick walkthrough. **Other** selections reveal a text field. **I'm not sure yet** is available on every question.

The standalone preview stores answers in this browser's local storage. It does not contact GapFinder, submit student data, or estimate admission chances. Suggestions are illustrative rules, not an AI assessment or official college requirements.

`college-journey.fragment.html` is the editable source used for the conversation preview. `college-journey.html` wraps that source for independent browser use. Keep both files in sync when editing. This directory is outside `web/public`, so adding it does not add a route or publish the prototype with the app.
