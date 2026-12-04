-- NORYXEN — Dados iniciais idempotentes
-- Nota: Nenhum administrador é criado aqui com senha fixa.
-- Configure ADMIN_BOOTSTRAP_* no .env ou realize o cadastro inicial seguro via /admin.

INSERT IGNORE INTO categories (id, name, slug, description, display_order) VALUES
  (1, 'Automações', 'automacoes', 'Robôs operacionais e automações de conferência, consulta e relatórios.', 1),
  (2, 'Sistemas', 'sistemas', 'Plataformas online para controle operacional e gestão corporativa.', 2),
  (3, 'Utilitários', 'utilitarios', 'Ferramentas auxiliares de produtividade e integração técnica.', 3);

INSERT IGNORE INTO solutions (
  id, category_id, name, slug, icon, description, long_description,
  publication_type, status, version, access_url, is_published, featured, display_order
) VALUES
  (
    1,
    1,
    'ROBOLOEC',
    'roboloec',
    'FileCheck2',
    'Automação de conferência de LOEC e geração de relatórios.',
    'Aplicativo Windows dedicado à validação automatizada de listas de objetos entregues em campo (LOEC), cruzamento de inconsistências e exportação estruturada de relatórios operacionais.',
    'windows',
    'active',
    '1.4.2',
    '',
    1,
    1,
    1
  ),
  (
    2,
    1,
    'ROBOFROTA',
    'robofrota',
    'Truck',
    'Automação de consultas e acompanhamento de veículos da frota.',
    'Automação desktop para monitoramento contínuo de movimentações, vencimentos, status de disponibilidade e histórico operacional da frota.',
    'windows',
    'active',
    '2.1.0',
    '',
    1,
    1,
    2
  ),
  (
    3,
    1,
    'ROBOSGPD',
    'robosgpd',
    'Activity',
    'Automação de consultas operacionais e acompanhamento das atividades.',
    'Solução automatizada para extração, conferência e acompanhamento de indicadores operacionais no SGPD com geração rápida de demonstrativos.',
    'windows',
    'active',
    '1.8.5',
    '',
    1,
    0,
    3
  ),
  (
    4,
    2,
    'CONTROLE DE OBJETOS RECONDICIONADOS',
    'controle-de-objetos-recondicionados',
    'PackageCheck',
    'Sistema para registro e acompanhamento de objetos recondicionados.',
    'Sistema web para rastreamento ponta a ponta de objetos recondicionados, com registro de entrada, triagem técnica, auditoria e histórico completo de movimentação.',
    'online',
    'active',
    '1.2.0',
    '',
    1,
    1,
    4
  ),
  (
    5,
    2,
    'CONTROLE DE REFUGO',
    'controle-de-refugo',
    'ClipboardList',
    'Sistema de gerenciamento e controle de lançamentos de refugo.',
    'Plataforma web corporativa para registro padronizado de ocorrências de refugo, classificação de motivos, conferência de lotes e relatórios gerenciais.',
    'online',
    'deploying',
    '0.9.4',
    '',
    1,
    0,
    5
  );

INSERT IGNORE INTO installers (
  id, solution_id, file_name, version, file_size, release_date, public_url, changelog, is_latest
) VALUES
  (
    1,
    1,
    'ROBOLOEC_Setup_1.4.2.exe',
    '1.4.2',
    '42.8 MB',
    '2026-11-18',
    '',
    'Otimização no processamento em lote de arquivos LOEC e melhoria na formatação dos relatórios exportados.',
    1
  ),
  (
    2,
    2,
    'ROBOFROTA_Setup_2.1.0.exe',
    '2.1.0',
    '38.4 MB',
    '2026-11-24',
    '',
    'Nova rotina de verificação automática de pendências veiculares e redução no tempo de resposta das consultas.',
    1
  ),
  (
    3,
    3,
    'ROBOSGPD_Setup_1.8.5.exe',
    '1.8.5',
    '35.1 MB',
    '2026-11-29',
    '',
    'Ajuste nos filtros de acompanhamento de atividades diárias e estabilidade aprimorada em conexões lentas.',
    1
  );

INSERT IGNORE INTO version_history (id, solution_id, installer_id, version, release_notes, released_at) VALUES
  (1, 1, 1, '1.4.2', 'Otimização no processamento em lote de arquivos LOEC e melhoria na formatação dos relatórios exportados.', '2026-11-18 10:00:00'),
  (2, 1, NULL, '1.4.0', 'Inclusão de resumo consolidado por unidade e validação preventiva de duplicidades.', '2026-10-10 14:30:00'),
  (3, 2, 2, '2.1.0', 'Nova rotina de verificação automática de pendências veiculares e redução no tempo de resposta das consultas.', '2026-11-24 09:15:00'),
  (4, 3, 3, '1.8.5', 'Ajuste nos filtros de acompanhamento de atividades diárias e estabilidade aprimorada em conexões lentas.', '2026-11-29 16:40:00'),
  (5, 4, NULL, '1.2.0', 'Painel consolidado de status de recondicionamento e exportação de histórico auditável.', '2026-11-20 11:00:00'),
  (6, 5, NULL, '0.9.4', 'Estrutura inicial de lançamentos de refugo e módulo de validação em fase final de implantação.', '2026-12-01 08:30:00');
