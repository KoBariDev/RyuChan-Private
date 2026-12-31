import yaml from 'js-yaml'

export function parseFrontmatter<T extends Record<string, unknown> = Record<string, unknown>>(text: string): { data: T, content: string } {
    const match = text.match(/^---\n([\s\S]+?)\n---\n([\s\S]*)$/)
    if (match) {
        try {
            const data = yaml.load(match[1])
            return { data: (data ?? {}) as T, content: match[2] }
        } catch (e) {
            console.error('Failed to parse frontmatter', e)
        }
    }
    return { data: {} as T, content: text }
}

export function stringifyFrontmatter(data: Record<string, unknown>, content: string): string {
    return `---\n${yaml.dump(data)}---\n${content}`
}
