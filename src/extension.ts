'use strict';

import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
    context.subscriptions.push(
        vscode.languages.registerDocumentSymbolProvider(
            { scheme: "file", language: "ruby", pattern: "**/*_spec.rb" },
            new RSpecDocumentSymbolProvider()
        )
    );
}

interface BlockInfo {
    symbol: vscode.DocumentSymbol;
    indent: number;
    startLine: number;
}

class RSpecDocumentSymbolProvider implements vscode.DocumentSymbolProvider {
    // Regex patterns for RSpec blocks
    private readonly describePattern = /^(\s*)(RSpec\.)?describe\s+(.+?)\s+do\s*$/;
    private readonly contextPattern = /^(\s*)context\s+(.+?)\s+do\s*$/;
    private readonly itPattern = /^(\s*)it\s+(.+?)\s+do\s*$/;
    private readonly itOneLinerPattern = /^(\s*)it\s*\{\s*(.+?)\s*\}\s*$/;
    private readonly sharedExamplesPattern = /^(\s*)shared_examples\s+(.+?)\s+do\s*$/;
    private readonly sharedContextPattern = /^(\s*)shared_context\s+(.+?)\s+do\s*$/;
    private readonly letPattern = /^(\s*)let[!]?\s*\(\s*:(\w+)\s*\)\s*\{?\s*(do)?\s*$/;
    private readonly beforeAfterPattern = /^(\s*)(before|after)\s*(\(\s*:(each|all|context|suite)\s*\))?\s*(do|\{)\s*$/;
    private readonly subjectPattern = /^(\s*)subject\s*(\(\s*:(\w+)\s*\))?\s*(do|\{)\s*$/;

    public provideDocumentSymbols(
        document: vscode.TextDocument,
        token: vscode.CancellationToken
    ): Promise<vscode.DocumentSymbol[]> {
        return new Promise((resolve) => {
            // Only process _spec.rb files
            if (!document.fileName.endsWith('_spec.rb')) {
                resolve([]);
                return;
            }

            const symbols: vscode.DocumentSymbol[] = [];
            const stack: BlockInfo[] = [];

            for (let i = 0; i < document.lineCount; i++) {
                const line = document.lineAt(i);
                const text = line.text;

                // Skip empty lines and comments
                if (text.trim() === '' || text.trim().startsWith('#')) {
                    continue;
                }

                let match: RegExpMatchArray | null;
                let symbol: vscode.DocumentSymbol | null = null;
                let indent = 0;

                // Check for describe block
                match = text.match(this.describePattern);
                if (match) {
                    indent = match[1].length;
                    const name = this.cleanDescription(match[3]);
                    symbol = new vscode.DocumentSymbol(
                        `describe ${name}`,
                        '',
                        vscode.SymbolKind.Class,
                        line.range,
                        line.range
                    );
                }

                // Check for context block
                if (!symbol) {
                    match = text.match(this.contextPattern);
                    if (match) {
                        indent = match[1].length;
                        const name = this.cleanDescription(match[2]);
                        symbol = new vscode.DocumentSymbol(
                            `context ${name}`,
                            '',
                            vscode.SymbolKind.Namespace,
                            line.range,
                            line.range
                        );
                    }
                }

                // Check for it block
                if (!symbol) {
                    match = text.match(this.itPattern);
                    if (match) {
                        indent = match[1].length;
                        const name = this.cleanDescription(match[2]);
                        symbol = new vscode.DocumentSymbol(
                            `it ${name}`,
                            '',
                            vscode.SymbolKind.Method,
                            line.range,
                            line.range
                        );
                    }
                }

                // Check for it one-liner
                if (!symbol) {
                    match = text.match(this.itOneLinerPattern);
                    if (match) {
                        indent = match[1].length;
                        const name = this.cleanDescription(match[2]);
                        symbol = new vscode.DocumentSymbol(
                            `it { ${name} }`,
                            '',
                            vscode.SymbolKind.Method,
                            line.range,
                            line.range
                        );
                    }
                }

                // Check for shared_examples
                if (!symbol) {
                    match = text.match(this.sharedExamplesPattern);
                    if (match) {
                        indent = match[1].length;
                        const name = this.cleanDescription(match[2]);
                        symbol = new vscode.DocumentSymbol(
                            `shared_examples ${name}`,
                            '',
                            vscode.SymbolKind.Module,
                            line.range,
                            line.range
                        );
                    }
                }

                // Check for shared_context
                if (!symbol) {
                    match = text.match(this.sharedContextPattern);
                    if (match) {
                        indent = match[1].length;
                        const name = this.cleanDescription(match[2]);
                        symbol = new vscode.DocumentSymbol(
                            `shared_context ${name}`,
                            '',
                            vscode.SymbolKind.Module,
                            line.range,
                            line.range
                        );
                    }
                }

                if (symbol) {
                    // Pop items from stack that have >= indent (siblings or ancestors)
                    while (stack.length > 0 && stack[stack.length - 1].indent >= indent) {
                        const popped = stack.pop()!;
                        this.updateSymbolRange(popped, document, i - 1);
                    }

                    // Add symbol to parent or root
                    if (stack.length > 0) {
                        stack[stack.length - 1].symbol.children.push(symbol);
                    } else {
                        symbols.push(symbol);
                    }

                    // Push to stack for nesting
                    stack.push({ symbol, indent, startLine: i });
                }
            }

            // Close any remaining open blocks
            while (stack.length > 0) {
                const popped = stack.pop()!;
                this.updateSymbolRange(popped, document, document.lineCount - 1);
            }

            resolve(symbols);
        });
    }

    private cleanDescription(desc: string): string {
        // Remove surrounding quotes (single, double, or percent literals)
        let cleaned = desc.trim();
        
        // Handle %q{} or %Q{} style
        if (/^%[qQ]?[\{\[\(<]/.test(cleaned)) {
            cleaned = cleaned.replace(/^%[qQ]?[\{\[\(<](.*)[\}\]\)>]$/, '$1');
        }
        // Handle regular quotes
        else if ((cleaned.startsWith("'") && cleaned.endsWith("'")) ||
                 (cleaned.startsWith('"') && cleaned.endsWith('"'))) {
            cleaned = cleaned.slice(1, -1);
        }
        
        // Remove trailing comma if present
        cleaned = cleaned.replace(/,\s*$/, '');
        
        return cleaned;
    }

    private updateSymbolRange(
        blockInfo: BlockInfo,
        document: vscode.TextDocument,
        endLine: number
    ): void {
        const startPos = document.lineAt(blockInfo.startLine).range.start;
        const endPos = document.lineAt(endLine).range.end;
        blockInfo.symbol.range = new vscode.Range(startPos, endPos);
    }
}

export function deactivate() {}

