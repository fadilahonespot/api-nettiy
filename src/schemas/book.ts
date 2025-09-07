import { z } from 'zod';

export const bookCreateSchema = z.object({
  title: z.string().min(1),
  author: z.string().min(1),
  year: z.number().int().optional().nullable(),
  description: z.string().optional().nullable()
});

export type BookCreateInput = z.infer<typeof bookCreateSchema>;

export const bookUpdateSchema = z.object({
  title: z.string().min(1).optional(),
  author: z.string().min(1).optional(),
  year: z.number().int().nullable().optional(),
  description: z.string().nullable().optional()
}).refine((obj) => Object.keys(obj).length > 0, {
  message: 'No fields to update'
});

export type BookUpdateInput = z.infer<typeof bookUpdateSchema>;


