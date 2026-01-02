# SpriteFlow

SpriteFlow is a modern, web-based spritesheet editor designed for game developers and pixel artists. It provides an intuitive set of tools to import, define, modify, and export sprites from a single spritesheet.

## Current Features and Functionality

### File Management
- **Spritesheet Import:** Easily import your spritesheets in `PNG` or `JPG` format using the file dialog or by dragging and dropping directly onto the workspace.
- **JSON Import and Export:** Save and load all your sprite definitions (name, position, size, pivot) in a `.json` file, allowing you to keep your sprite settings synchronized with your project.
- **Sprite Export:** Export selected sprites as individual `PNG` files. If you select multiple sprites, they will be automatically downloaded in an organized `.zip` file.

### Interactive Workspace
- **Fluid Navigation:** Pan and Zoom in the workspace with the mouse and keyboard shortcuts for detailed inspection.
- **Direct Creation and Manipulation:** Draw rectangles directly on the spritesheet to create new sprites. Select, move, and resize them intuitively with control handlers.
- **Visual Previews:** See a real-time preview of the slicing grid before applying the division.

### Slicing Tools
- **Grid by Cell Size:** Define the exact size of each cell (width and height), and the tool will generate sprites based on that grid.
- **Grid by Cell Count:** Specify how many columns and rows make up your spritesheet, and the tool will automatically calculate the size of each cell.
- **Offset and Padding:** Precisely adjust the starting point of the grid (offset) and the space between each sprite (padding) for compatibility with any spritesheet format.

### Properties Panel
- **Detailed Editing:** Modify the name, position (`X`, `Y`), dimensions (`Width`, `Height`), and pivot point of each selected sprite.
- **Sprite Locking:** Protect individual sprites from accidental modifications.
- **Sprite Management:** Easily duplicate and delete sprites from the sprite list.

### Customization and Visualization
- **Themes:** Switch between light, dark, and your operating system's theme.
- **Display Filters:** Inspect the individual color channels (`R`, `G`, `B`, `A`) of your spritesheet.
- **Editor Settings:** Customize the sprite highlight color, the workspace background, and enable a pixel grid for perfect alignment.
- **Keyboard Shortcuts:** Speed up your workflow with shortcuts for the most common actions.