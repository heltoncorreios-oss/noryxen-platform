import type { Request, Response } from 'express';
import { execute, query, queryOne } from '../config/db.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { sanitizeText, slugify } from '../utils/security.ts';

export async function getPublicCategories(_req: Request, res: Response): Promise<void> {
  try {
    const categories = await query<{
      id: number;
      name: string;
      slug: string;
      description: string | null;
      display_order: number;
      published_count: number;
    }>(`
      SELECT
        c.id, c.name, c.slug, c.description, c.display_order,
        COUNT(CASE WHEN s.is_published = 1 THEN 1 END) AS published_count
      FROM categories c
      LEFT JOIN solutions s ON s.category_id = c.id
      GROUP BY c.id, c.name, c.slug, c.description, c.display_order
      ORDER BY c.display_order ASC, c.id ASC
    `);

    res.json({
      categories: categories.map((c) => ({
        ...c,
        id: Number(c.id),
        display_order: Number(c.display_order),
        published_count: Number(c.published_count),
      })),
    });
  } catch (error) {
    console.error('Erro ao listar categorias:', error);
    res.status(500).json({ error: 'Erro ao carregar categorias.' });
  }
}

export async function getAdminCategories(_req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const categories = await query<{
      id: number;
      name: string;
      slug: string;
      description: string | null;
      display_order: number;
      total_count: number;
    }>(`
      SELECT
        c.id, c.name, c.slug, c.description, c.display_order,
        COUNT(s.id) AS total_count
      FROM categories c
      LEFT JOIN solutions s ON s.category_id = c.id
      GROUP BY c.id, c.name, c.slug, c.description, c.display_order
      ORDER BY c.display_order ASC, c.id ASC
    `);

    res.json({
      categories: categories.map((c) => ({
        ...c,
        id: Number(c.id),
        display_order: Number(c.display_order),
        total_count: Number(c.total_count),
      })),
    });
  } catch (error) {
    console.error('Erro ao listar categorias administrativas:', error);
    res.status(500).json({ error: 'Erro ao carregar categorias.' });
  }
}

export async function createCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const name = sanitizeText(req.body?.name, 100);
    const description = sanitizeText(req.body?.description, 255);
    const displayOrder = Number.isFinite(Number(req.body?.display_order))
      ? Number(req.body.display_order)
      : 10;

    if (name.length < 2) {
      res.status(400).json({ error: 'Informe um nome de categoria válido.' });
      return;
    }

    const slug = slugify(sanitizeText(req.body?.slug, 120) || name);
    if (!slug) {
      res.status(400).json({ error: 'Slug inválido para categoria.' });
      return;
    }

    const duplicate = await queryOne<{ id: number }>(
      'SELECT id FROM categories WHERE slug = ? LIMIT 1',
      [slug]
    );
    if (duplicate) {
      res.status(409).json({ error: 'Já existe uma categoria com esse identificador.' });
      return;
    }

    const inserted = await execute(
      'INSERT INTO categories (name, slug, description, display_order) VALUES (?, ?, ?, ?)',
      [name, slug, description || null, displayOrder]
    );

    res.status(201).json({
      category: {
        id: inserted.insertId,
        name,
        slug,
        description,
        display_order: displayOrder,
        total_count: 0,
      },
    });
  } catch (error) {
    console.error('Erro ao criar categoria:', error);
    res.status(500).json({ error: 'Falha ao cadastrar categoria.' });
  }
}

export async function updateCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }

    const name = sanitizeText(req.body?.name, 100);
    const description = sanitizeText(req.body?.description, 255);
    const displayOrder = Number.isFinite(Number(req.body?.display_order))
      ? Number(req.body.display_order)
      : 0;

    if (name.length < 2) {
      res.status(400).json({ error: 'Nome da categoria obrigatório.' });
      return;
    }

    const result = await execute(
      'UPDATE categories SET name = ?, description = ?, display_order = ? WHERE id = ?',
      [name, description || null, displayOrder, id]
    );

    if (result.affectedRows === 0) {
      res.status(404).json({ error: 'Categoria não encontrada.' });
      return;
    }

    const updated = await queryOne<{
      id: number;
      name: string;
      slug: string;
      description: string | null;
      display_order: number;
    }>('SELECT id, name, slug, description, display_order FROM categories WHERE id = ? LIMIT 1', [
      id,
    ]);

    res.json({ category: updated });
  } catch (error) {
    console.error('Erro ao atualizar categoria:', error);
    res.status(500).json({ error: 'Falha ao atualizar categoria.' });
  }
}

export async function deleteCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }

    const linked = await queryOne<{ total: number }>(
      'SELECT COUNT(*) AS total FROM solutions WHERE category_id = ?',
      [id]
    );
    if (Number(linked?.total ?? 0) > 0) {
      res.status(409).json({
        error: 'Não é possível excluir uma categoria que possui soluções vinculadas.',
      });
      return;
    }

    const result = await execute('DELETE FROM categories WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      res.status(404).json({ error: 'Categoria não encontrada.' });
      return;
    }

    res.json({ deleted: true, id });
  } catch (error) {
    console.error('Erro ao excluir categoria:', error);
    res.status(500).json({ error: 'Falha ao excluir categoria.' });
  }
}
