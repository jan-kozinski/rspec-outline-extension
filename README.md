# RSpec Outline

A VS Code extension that provides document symbols for RSpec test files (`*_spec.rb`), enabling:

- **Sticky Scroll** - See the current `describe`, `context`, and `it` block hierarchy at the top of the editor
- **Outline View** - Navigate your spec file structure in the sidebar
- **Breadcrumbs** - See your current location in the test hierarchy

## Features

Recognizes and outlines:
- `describe` blocks (shown as Classes)
- `context` blocks (shown as Namespaces)
- `it` blocks (shown as Methods)
- `shared_examples` blocks (shown as Modules)
- `shared_context` blocks (shown as Modules)

## Installation

### From Source

1. Clone or copy this extension folder
2. Run `npm install` to install dependencies
3. Run `npm run compile` to compile TypeScript
4. Copy the folder to your VS Code extensions directory:
   - **macOS**: `~/.vscode/extensions/`
   - **Windows**: `%USERPROFILE%\.vscode\extensions\`
   - **Linux**: `~/.vscode/extensions/`
5. Restart VS Code

### Package as VSIX

1. Install vsce: `npm install -g @vscode/vsce`
2. Run `vsce package`
3. Install the generated `.vsix` file via VS Code: Extensions → ... → Install from VSIX

## Usage

Simply open any `*_spec.rb` file. The extension automatically activates and provides:

1. **Outline View**: Open the Outline panel in the Explorer sidebar to see your test structure
2. **Sticky Scroll**: Enable via `Editor: Sticky Scroll` setting - you'll see the current describe/context/it hierarchy

## Example

For a spec file like:

```ruby
RSpec.describe User do
  describe '#valid?' do
    context 'when email is present' do
      it 'returns true' do
        # ...
      end
    end
  end
end
```

You'll see a hierarchical outline:
- describe User
  - describe #valid?
    - context when email is present
      - it returns true

## Settings

No additional settings required. The extension works automatically for all `*_spec.rb` files.

## License

MIT

