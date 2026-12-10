---
sidebar_position: 3
id: pdf-editor
title: 'Edit PDF Documents'
description: 'Fill in, sign, annotate, and edit PDF documents in the browser with the PDF Viewer'
draft: false
---

# Edit PDF Documents

With the **PDF Viewer**, you can edit PDF documents directly in OpenCloud. You can fill in forms, sign documents, add text, highlights, drawings, images, and comments, and rearrange or delete pages. Your changes are saved back to the same file in OpenCloud, so you don't need to download and upload the document again.

The PDF Viewer is available as of OpenCloud 9.3.0. It is based on PDF.js and saves your changes as a standard PDF file.

## Open a PDF document

- Click a PDF file in the file list to open it in the PDF Viewer.
- Alternatively, open the context menu of the file by right-clicking it or clicking the three dots, then select **Open with...** → **PDF Viewer**.

  <img src={require("./img/pdf-editor/open-with-pdf-viewer.png").default} alt="Open with PDF Viewer in the context menu" width="1920" height="982" loading="lazy" decoding="async"/>

The document opens in the PDF Viewer.

<img src={require("./img/pdf-editor/pdf-viewer-overview.png").default} alt="PDF document opened in the PDF Viewer" width="1920" height="982" loading="lazy" decoding="async"/>

## The toolbar

All tools are available in the toolbar above the document.

<img src={require("./img/pdf-editor/toolbar.png").default} alt="Toolbar of the PDF Viewer" width="932" height="44" loading="lazy" decoding="async"/>

| Tool                     | What it does                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------ |
| **Toggle sidebar**       | Shows page thumbnails, so you can navigate, move, and delete pages.                  |
| **Find in document**     | Searches the text of the document.                                                   |
| **Previous / Next page** | Moves between pages. You can also enter a page number.                               |
| **Zoom out / Zoom in**   | Changes the zoom level. Use the zoom menu to select a fixed zoom level.              |
| **Undo / Redo**          | Reverts or repeats your last changes.                                                |
| **Add signature**        | Adds a typed, drawn, or uploaded signature.                                          |
| **Highlight text**       | Highlights text in the document.                                                     |
| **Add text**             | Adds a text box anywhere on the page.                                                |
| **Draw**                 | Draws freehand on the page.                                                          |
| **Add image**            | Inserts an image from your device or from OpenCloud.                                 |
| **Comments**             | Shows all comments in the document.                                                  |
| **Print**                | Prints the document, including filled-in form fields.                                |
| **More actions**         | Opens further options, for example presentation mode, rotation, and scrolling modes. |

The small arrow next to a tool opens its settings, for example color, size, thickness, or opacity.

## Fill in forms

If a PDF document contains form fields, you can fill them in directly in the PDF Viewer.

- Click a text field and enter your text.
- Select checkboxes and options with a click.
- Choose an entry from a drop-down list.

  <img src={require("./img/pdf-editor/fill-form.png").default} alt="Filled-in form in the PDF Viewer" width="1920" height="982" loading="lazy" decoding="async"/>

:::note
Form fields work, but scripts in PDF forms are not run. Calculated fields and script-based validation are therefore not available.
:::

## Sign a document

- Click **Add signature** in the toolbar.
- Choose how you want to create your signature:
  - **Type**: Enter your name. It is shown in a handwritten style.

    <img src={require("./img/pdf-editor/signature-type.png").default} alt="Type a signature" width="500" height="518" loading="lazy" decoding="async"/>

  - **Draw**: Draw your signature with the mouse or trackpad. Use **Drawing thickness** to adjust the line.

    <img src={require("./img/pdf-editor/signature-draw.png").default} alt="Draw a signature" width="500" height="518" loading="lazy" decoding="async"/>

  - **Image**: Click **Upload file** to use an image of your signature, or select **Or pick from cloud** to choose an image stored in OpenCloud. A photo or scan of your signature on white paper works best.

    <img src={require("./img/pdf-editor/signature-image.png").default} alt="Upload an image of a signature" width="500" height="518" loading="lazy" decoding="async"/>

- Enter a **Description (alt text)** for the signature, if it is not filled in automatically.
- Turn on **Save signature** if you want to reuse the signature. You can then select it under **Saved signatures** next to **Add signature**.
- Click **Add**.
- Drag the signature to the right position and resize it using the corner handles.

  <img src={require("./img/pdf-editor/signature-placed.png").default} alt="Signature placed on the signature line" width="1920" height="982" loading="lazy" decoding="async"/>

:::info
Saved signatures are only kept while the PDF Viewer is open. They are not stored in your browser. Images for signatures can be PNG, JPEG, WebP, or AVIF files. SVG files are not supported.
:::

## Add text

- Click **Add text** in the toolbar.
- Click the position on the page where you want to add the text.
- Enter your text.

  <img src={require("./img/pdf-editor/add-text.png").default} alt="Text box with a date on the page" width="1920" height="982" loading="lazy" decoding="async"/>

Use the arrow next to **Add text** to change the color and size of the text.

## Highlight text

- Click **Highlight text** in the toolbar.
- Select the text you want to highlight.

  <img src={require("./img/pdf-editor/highlight.png").default} alt="Highlighted text in the PDF Viewer" width="1920" height="982" loading="lazy" decoding="async"/>

Use the small toolbar below the highlight to change its color, add a comment, or delete it.

## Add comments

- Select a highlight, text box, drawing, or signature.
- Click the comment icon in the small toolbar below it.
- Enter your comment and click **Add**.

  <img src={require("./img/pdf-editor/add-comment.png").default} alt="Add a comment" width="500" height="267" loading="lazy" decoding="async"/>

A comment icon is shown next to the commented element. Click **Comments** in the toolbar to see all comments in the document.

<img src={require("./img/pdf-editor/comments-panel.png").default} alt="Comments overview in the PDF Viewer" width="1920" height="982" loading="lazy" decoding="async"/>

## Draw

- Click **Draw** in the toolbar.
- Draw on the page with the mouse or trackpad.

Use the arrow next to **Draw** to change the color, thickness, and opacity of the line.

<img src={require("./img/pdf-editor/draw.png").default} alt="Drawing and drawing settings in the PDF Viewer" width="1920" height="982" loading="lazy" decoding="async"/>

## Add images

- Click the arrow next to **Add image** in the toolbar.
- Select **From this device** to upload an image, or **From cloud** to choose an image stored in OpenCloud.

  <img src={require("./img/pdf-editor/add-image.png").default} alt="Options for adding an image" width="240" height="145" loading="lazy" decoding="async"/>

- Drag the image to the right position and resize it using the corner handles.

## Move or delete pages

- Click **Toggle sidebar** in the toolbar. The sidebar shows all pages of the document.
- Click the three dots below a page.
- Select **Move page up**, **Move page down**, or **Delete page**.

  <img src={require("./img/pdf-editor/pages.png").default} alt="Page options in the sidebar" width="1920" height="982" loading="lazy" decoding="async"/>

## Save your changes

The PDF Viewer does not save your changes automatically.

- Click **Save** next to the file name, or press `Ctrl` + `S` (`Cmd` + `S` on macOS).

  <img src={require("./img/pdf-editor/save.png").default} alt="Save button next to the file name" width="430" height="80" loading="lazy" decoding="async"/>

- To save the document as a new file, open the context menu next to the file name and select **Save as**.

If you close the PDF Viewer with unsaved changes, OpenCloud asks whether you want to save them. Select **Save** to keep your changes, **Don't Save** to discard them, or **Cancel** to return to the document.

<img src={require("./img/pdf-editor/unsaved-changes.png").default} alt="Unsaved changes dialog" width="500" height="188" loading="lazy" decoding="async"/>

Done! Your changes are saved in the PDF document in OpenCloud.

:::note
If you only have read access to a PDF document, the editing tools are not available. You can still fill in forms and print the document, but you cannot save your changes.
:::
