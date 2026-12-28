// Marks what the local editor can open. Visitors never get these attributes.
export const editable = (key: string) => (process.env.NODE_ENV === 'development' ? { 'data-edit': key } : {});
