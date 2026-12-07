export declare const MAX_COMMENT_THREADS = 256
export declare const MAX_THREAD_REPLIES = 64

export type DocumentOutlineOptions = {
  maxHeadingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | number
}

export type DocumentOutlineEntry = Readonly<{
  id: string
  slug: string
  level: number
  text: string
  line: number
  parentId: string | null
}>

export type FindAndReplaceOptions = {
  matchCase?: boolean
  wholeWord?: boolean
  replaceAll?: boolean
}

export type DocumentSearchMatch = Readonly<{
  startOffset: number
  endOffset: number
  excerpt: string
}>

export type FindAndReplaceResult = Readonly<{
  nextText: string
  matchCount: number
  replacedCount: number
  matches: readonly DocumentSearchMatch[]
}>

export type DocumentVariableResolver = (token: string) => unknown

export type DocumentVariableBinding = Readonly<{
  token: string
  raw: string
  value: string | null
  resolved: boolean
  startOffset: number
  endOffset: number
}>

export type BindDocumentVariablesResult = Readonly<{
  rendered: string
  bindings: readonly DocumentVariableBinding[]
}>

export type CommentTargetKind =
  | 'document'
  | 'range'
  | 'cell'
  | 'worksheet'
  | 'row'
  | 'table'
  | 'slide'
  | 'presentation'
  | (string & {})

export type ThreadCommentReplyInput = {
  id?: string
  author: string
  text: string
  createdAt?: string | number
}

export type ThreadCommentReply = Readonly<{
  id: string
  author: string
  text: string
  createdAt: string
}>

export type ThreadCommentInput = {
  id?: string
  targetId: string
  targetKind: CommentTargetKind
  quote?: string
  author: string
  text: string
  createdAt?: string | number
  resolved?: boolean
  replies?: readonly ThreadCommentReplyInput[]
}

export type ThreadComment = Readonly<{
  id: string
  targetId: string
  targetKind: CommentTargetKind
  quote: string
  author: string
  text: string
  createdAt: string
  resolved: boolean
  replies: readonly ThreadCommentReply[]
}>

export type ListThreadsOptions = {
  targetKind?: CommentTargetKind | null
  includeResolved?: boolean
}

export type ThreadCommentStore = Readonly<{
  addThread(input: Omit<ThreadCommentInput, 'resolved' | 'replies'>): ThreadComment
  replyThread(threadId: string, reply: ThreadCommentReplyInput): ThreadComment
  resolveThread(threadId: string, resolved?: boolean): ThreadComment
  deleteThread(threadId: string): boolean
  getThreadsForTarget(targetId: string): readonly ThreadComment[]
  listThreads(options?: ListThreadsOptions): readonly ThreadComment[]
  toJSON(): readonly ThreadComment[]
}>

export declare function extractDocumentOutline(
  markdown: string,
  options?: DocumentOutlineOptions,
): readonly DocumentOutlineEntry[]

export declare function findAndReplaceDocument(
  text: string,
  query: string,
  replacement?: string,
  options?: FindAndReplaceOptions,
): FindAndReplaceResult

export declare function bindDocumentVariables(
  markdown: string,
  resolveVariable: DocumentVariableResolver,
): BindDocumentVariablesResult

export declare function createThreadCommentStore(
  initialThreads?: readonly ThreadCommentInput[],
): ThreadCommentStore
