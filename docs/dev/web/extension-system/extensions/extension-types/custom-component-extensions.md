---
title: 'Custom component extensions'
sidebar_position: 3
id: custom-component-extensions
---

## Extension Type CustomComponent

CustomComponent extensions need to define one or multiple `extensionPointId`s as render target. A `CustomComponentTarget` component for this very
extension point needs to be mounted in the current view.

### Configuration

To define a custom component extension, you implement the `CustomComponentExtension` interface.
Here's what it looks like:

```typescript
interface CustomComponentExtension<T extends AnyComponent = AnyComponent> {
  id: string
  type: 'customComponent'
  extensionPointIds?: string[]
  content: Slot | Component
  componentProps?: () => Record<string, unknown>
}
```

For `id`, `type`, and `extensionPointIds`, please see [base configuration section](../index.md#base-configuration) in the extensions docs.

The `content` property specifies a render function or a Component for the target extension point. Use `componentProps` to pass props to that component.
The `CustomComponentTarget` passes its own `componentProps`, attributes and slots on to the component as well.

The type parameter `T` describes the component that an extension point takes. It is only used for type checks, see
[describing the component](#describing-the-component).

### Example

A simple example for a custom component extension could be a `NyanCat` progress bar component, being
targeted at the `global-progress-bar` extension point as render target.

```typescript title="src/extensions.ts"
import { defineExtension, progressBarExtensionPoint } from '@opencloud-eu/web-pkg'
import NyanCat from './components/NyanCat.vue'

const extension = defineExtension(progressBarExtensionPoint, {
  id: 'com.github.opencloud-eu.web.app.progress-bars.nyan-cat',
  content: NyanCat,
  userPreference: {
    optionLabel: $gettext('Nyan Cat progress bar')
  }
})
```

`defineExtension` takes `type` and `extensionPointIds` from the extension point. It also checks that `NyanCat` takes
the props that the extension point hands over, see below.

### Describing the component

An extension point can describe the component it takes with `CustomComponent<Props, Slots, Emits>`: the props the
component gets, the slots it may offer and the events it may emit. The progress bar extension point does it like this:

```typescript
import { CustomComponent, CustomComponentExtension, ExtensionPoint } from '@opencloud-eu/web-pkg'

type ProgressBarProps = {
  progress: number | null
  active: boolean
  updateInterval?: number
}

export const progressBarExtensionPoint: ExtensionPoint<
  CustomComponentExtension<CustomComponent<ProgressBarProps>>
> = {
  id: 'app.runtime.global-progress-bar',
  extensionType: 'customComponent'
}
```

`CustomComponent` only describes the interface. The component itself can be defined in any way, for example as a
single file component or as a functional component.

With such a description, `defineExtension` rejects a component in the type check when

- it requires a prop that the extension point does not hand over and that `componentProps` does not provide,
- it takes a prop of another type than the extension point hands over,
- one of its slots hands over other slot props than the extension point describes.

A component does not need to use all props. An extension point without a description, i.e.
`ExtensionPoint<CustomComponentExtension>`, takes any component.

The `CustomComponentTarget` of a described extension point checks its `componentProps` and slots against the
description as well, see [rendering the extensions](../extension-points.md#rendering-the-extensions).
