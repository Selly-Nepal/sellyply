# Sellyply kitchen visualizer PRD

Status: MVP scope confirmed on December 14, 2026.

## Goal

Help shoppers compare how laminate finishes look on upper and lower kitchen cabinets before requesting a physical sample or making a purchase. The visualizer should open quickly on a phone and preserve the photographed lighting of each room.

## Experience

1. Open the visualizer and see Window Kitchen in Warm White. Choose between Window Kitchen and Front Kitchen.
2. Expand Upper cabinets or Lower cabinets and select a numbered front. The menu mirrors the kitchen layout, with stacked drawers shown one above the other. Clicking a door or drawer in the scene opens its menu and selects the corresponding number.
3. Choose Warm White, Natural Oak, or Charcoal for the selected front. To change the whole row, choose All and then a finish. When the row has several finishes, All displays Mixed. Collapsing the menu keeps the selected target.
4. Turn on Paint, choose a swatch, then tap doors or drawers in the image or numbered menu to apply that finish repeatedly. Undo reverses the last paint action in the current kitchen. Tap Paint again or press Escape to return to selection mode.
5. Switch kitchen and return to find that kitchen's selections intact while the page is open. Reset restores both groups in the current kitchen to Warm White. Reloading starts a fresh preview.

Window Kitchen has six upper doors and nine lower fronts. Front Kitchen has six upper doors and eight lower fronts. Each of the 29 fronts is independently editable. Countertops and walls are fixed. Rotation, accounts, saved designs, downloads, search, and additional room types are outside MVP scope.

Window Kitchen has a clear floor and an unobstructed view of all lower fronts. The kitchen fills the viewport behind translucent controls. On desktop, the kitchen selector starts on the left and finish controls on the right. Drag a dotted header or focus it and use arrow keys to move a panel. Double-click the header or press Home to restore its automatic position. On narrow screens, selecting a numbered front brings it into view. Direct paint taps keep the view steady.

## Implementation

Django serves a template and a small scene and finish manifest. Use Django admin to manage the two published scenes and three finishes. Vanilla JavaScript and Canvas 2D handle preview state and compositing in the browser.

Prepare original fixed-camera renders in Blender. Export a base image, one mask per front with foreground objects excluded, and lighting information for each scene. Map each laminate scan to the cabinet planes using physical grain scale and direction. Combine the mapped finish with the room lighting and then composite it into the mask. With three finishes, pre-rendered, cropped per-front overlays are also viable if they produce better fidelity within the asset budget. Either delivery method uses the same UI and state model.

Load the default scene first. Load the second room and the assets for additional finishes on demand, cache them for the visit, and show loading or retry feedback if a request is slow or fails. Serve versioned images through a CDN in production.

## Acceptance criteria

- The two views and three finishes are available on desktop and mobile. All choices can be operated by keyboard and expose their selection state.
- A finish change affects only the selected door, drawer, or row. The menu and scene agree on the selected front. Doors maintain believable shadows, grain direction and scale. Handles, furniture and other foreground objects retain their appearance.
- Choices remain independent across kitchens while the page is open. Reset affects only the current kitchen.
- Choosing a swatch in Paint mode leaves every front unchanged until the user paints one. Undo history is separate for each kitchen and clears on a regular finish edit or kitchen reset.
- Dragging a panel never applies paint. Panels stay within the viewport after a resize.
- No scene asset from the reference website is shipped. The production palette is checked against actual laminate samples.
- Proposed release budgets are at most 500 KB transferred for the initial visualizer page and default scene, and an already loaded finish applies within 100 ms on the target mid-range phone. Verify a cold load on a throttled mobile connection and compare the production images to the original renders at phone and desktop sizes.

## Reference and prototype

[CenturyPly kitchen visualizer](https://designnavigator.centuryply.com/visualiser/kitchen) informed the fixed kitchen chooser and swatch workflow. See [clickable prototype](mockup/index.html) for the Sellyply layout. The prototype uses generated kitchen imagery and approximate color masks. Its oak grain and colors are illustrative.
