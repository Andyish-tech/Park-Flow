# ParkFlow UI Asset Pack

This pack contains editable SVG assets recreated as clean frontend-ready vector files based on the supplied ParkFlow dashboard reference.

## Contents
- `icons/`: standalone 24x24 SVG interface icons. They use `currentColor`, so set their colour through CSS.
- `images/car-top-view.svg`: reusable top-down car illustration for parking slot occupancy.
- `reference-dashboard.webp`: original supplied reference image for visual comparison.

## Suggested React usage

```jsx
<img src="/assets/images/car-top-view.svg" alt="Parked vehicle" />
<img src="/assets/icons/dashboard.svg" alt="" />
```

For inline SVG icons, import the SVG as a URL or use an SVG loader supported by your Vite setup. The SVGs use `currentColor`; when used as `<img>`, CSS `color` will not recolour the internal SVG. Use inline SVG/component imports if dynamic icon colour is needed.

## Suggested mapping
- Sidebar: `dashboard.svg`, `parking.svg`, `calendar-clock.svg`, `card.svg`
- Header: `layers.svg`, `bell.svg`, `user.svg`
- Controls: `search.svg`, `filter.svg`, `download.svg`, `upload.svg`, `close.svg`, `check.svg`
- Account actions: `settings.svg`, `power.svg`
- Parking slots: `car-top-view.svg`, `map-pin.svg`, `clock.svg`

## Notes
The uploaded screenshot is a flattened raster reference, not the original Figma source file. Individual original icon/image files cannot be recovered perfectly from it. The SVGs in this pack are clean, editable recreations intended to match the visual language and provide practical frontend assets. The car illustration is an original vector recreation, not a pixel extraction from the screenshot.
