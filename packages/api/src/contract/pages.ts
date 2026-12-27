/** Pages: the titles, and one document as the editor stored it. */

export interface PageSummary {
  id: string
  title: string
  /** Pages nest one level in the web app's tree; null is a top-level page. */
  parentId: string | null
  position: number
  updatedAt: string
}

export interface PagesResponse {
  pages: PageSummary[]
}

export interface PageResponse {
  page: PageSummary & {
    /**
     * The document, as the editor stores it: a ProseMirror/TipTap node tree.
     *
     * Sent as-is rather than flattened to text or HTML on the server, because
     * the phone's renderer is the thing that decides what it can draw - and a
     * server that pre-flattened would have to guess. `unknown` on the wire: it
     * is a tree of nodes, and the reader walks it defensively.
     */
    doc: unknown
  }
}
