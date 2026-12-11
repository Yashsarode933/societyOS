'use client';

import * as React from 'react';

export const Textarea = (props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => {
  return <textarea className="rounded-md border p-2" {...props} />;
};
