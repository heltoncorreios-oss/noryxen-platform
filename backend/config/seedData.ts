export interface SeedCategory {
  slug: string;
  name: string;
  description: string;
  display_order: number;
}

export interface SeedSolution {
  categorySlug: string;
  name: string;
  slug: string;
  icon: string;
  description: string;
  long_description: string;
  publication_type: 'online' | 'windows';
  status: 'active' | 'deploying' | 'maintenance' | 'draft';
  version: string;
  access_url: string;
  is_published: number;
  featured: number;
  display_order: number;
  installer?: {
    file_name: string;
    version: string;
    file_size: string;
    release_date: string;
    public_url: string;
    changelog: string;
  };
  history: Array<{
    version: string;
    release_notes: string;
    released_at: string;
    linkedToInstaller?: boolean;
  }>;
}

export const DEMO_CATEGORIES: SeedCategory[] = [
  {
    name: 'Automações',
    slug: 'automacoes',
    description: 'Robôs operacionais e automações de conferência, consulta e relatórios.',
    display_order: 1,
  },
  {
    name: 'Sistemas',
    slug: 'sistemas',
    description: 'Plataformas online para controle operacional e gestão corporativa.',
    display_order: 2,
  },
  {
    name: 'Aplicativos',
    slug: 'aplicativos',
    description: 'Aplicativos móveis Android (.apk) e ferramentas desktop corporativas.',
    display_order: 3,
  },
  {
    name: 'Utilitários',
    slug: 'utilitarios',
    description: 'Ferramentas auxiliares de produtividade e integração técnica.',
    display_order: 4,
  },
];

export const DEMO_SOLUTIONS: SeedSolution[] = [
  {
    categorySlug: 'automacoes',
    name: 'ROBOLOEC',
    slug: 'roboloec',
    icon: 'FileCheck2',
    description: 'Automação de conferência de LOEC e geração de relatórios.',
    long_description:
      'Aplicativo Windows dedicado à validação automatizada de listas de objetos entregues em campo (LOEC), cruzamento de inconsistências e exportação estruturada de relatórios operacionais.',
    publication_type: 'windows',
    status: 'active',
    version: '1.4.2',
    access_url: '',
    is_published: 1,
    featured: 1,
    display_order: 1,
    installer: {
      file_name: 'ROBOLOEC_Setup_1.4.2.exe',
      version: '1.4.2',
      file_size: '42.8 MB',
      release_date: '2026-11-18',
      public_url: '',
      changelog:
        'Otimização no processamento em lote de arquivos LOEC e melhoria na formatação dos relatórios exportados.',
    },
    history: [
      {
        version: '1.4.2',
        release_notes:
          'Otimização no processamento em lote de arquivos LOEC e melhoria na formatação dos relatórios exportados.',
        released_at: '2026-11-18 10:00:00',
        linkedToInstaller: true,
      },
      {
        version: '1.4.0',
        release_notes:
          'Inclusão de resumo consolidado por unidade e validação preventiva de duplicidades.',
        released_at: '2026-10-10 14:30:00',
      },
    ],
  },
  {
    categorySlug: 'automacoes',
    name: 'ROBOFROTA',
    slug: 'robofrota',
    icon: 'Truck',
    description: 'Automação de consultas e acompanhamento de veículos da frota.',
    long_description:
      'Automação desktop para monitoramento contínuo de movimentações, vencimentos, status de disponibilidade e histórico operacional da frota.',
    publication_type: 'windows',
    status: 'active',
    version: '2.1.0',
    access_url: '',
    is_published: 1,
    featured: 1,
    display_order: 2,
    installer: {
      file_name: 'ROBOFROTA_Setup_2.1.0.exe',
      version: '2.1.0',
      file_size: '38.4 MB',
      release_date: '2026-11-24',
      public_url: '',
      changelog:
        'Nova rotina de verificação automática de pendências veiculares e redução no tempo de resposta das consultas.',
    },
    history: [
      {
        version: '2.1.0',
        release_notes:
          'Nova rotina de verificação automática de pendências veiculares e redução no tempo de resposta das consultas.',
        released_at: '2026-11-24 09:15:00',
        linkedToInstaller: true,
      },
    ],
  },
  {
    categorySlug: 'automacoes',
    name: 'ROBOSGPD',
    slug: 'robosgpd',
    icon: 'Activity',
    description: 'Automação de consultas operacionais e acompanhamento das atividades.',
    long_description:
      'Solução automatizada para extração, conferência e acompanhamento de indicadores operacionais no SGPD com geração rápida de demonstrativos.',
    publication_type: 'windows',
    status: 'active',
    version: '1.8.5',
    access_url: '',
    is_published: 1,
    featured: 0,
    display_order: 3,
    installer: {
      file_name: 'ROBOSGPD_Setup_1.8.5.exe',
      version: '1.8.5',
      file_size: '35.1 MB',
      release_date: '2026-11-29',
      public_url: '',
      changelog:
        'Ajuste nos filtros de acompanhamento de atividades diárias e estabilidade aprimorada em conexões lentas.',
    },
    history: [
      {
        version: '1.8.5',
        release_notes:
          'Ajuste nos filtros de acompanhamento de atividades diárias e estabilidade aprimorada em conexões lentas.',
        released_at: '2026-11-29 16:40:00',
        linkedToInstaller: true,
      },
    ],
  },
  {
    categorySlug: 'automacoes',
    name: 'ROBOTRANSFER',
    slug: 'robotransfer',
    icon: 'CorreiosRoboTransfer',
    description: 'Automação para transferência e movimentação de arquivos e dados operacionais.',
    long_description:
      'Aplicativo Windows dedicado à automatização de transferências, envio e recebimento de arquivos e informações operacionais dos Correios.',
    publication_type: 'windows',
    status: 'active',
    version: '1.0.0',
    access_url: '',
    is_published: 1,
    featured: 0,
    display_order: 4,
    installer: {
      file_name: 'RoboTransfer_Setup_1.0.0.exe',
      version: '1.0.0',
      file_size: 'N/D',
      release_date: '2026-12-23',
      public_url: '',
      changelog: 'Cadastro inicial da automação RoboTransfer no ecossistema.',
    },
    history: [
      {
        version: '1.0.0',
        release_notes: 'Cadastro inicial da automação RoboTransfer no ecossistema.',
        released_at: '2026-12-23 09:00:00',
        linkedToInstaller: true,
      },
    ],
  },
  {
    categorySlug: 'sistemas',
    name: 'CONTROLE DE OBJETOS RECONDICIONADOS',
    slug: 'controle-de-objetos-recondicionados',
    icon: 'PackageCheck',
    description: 'Sistema para registro e acompanhamento de objetos recondicionados.',
    long_description:
      'Sistema web para rastreamento ponta a ponta de objetos recondicionados, com registro de entrada, triagem técnica, auditoria e histórico completo de movimentação.',
    publication_type: 'online',
    status: 'active',
    version: '1.2.0',
    access_url: '',
    is_published: 1,
    featured: 1,
    display_order: 4,
    history: [
      {
        version: '1.2.0',
        release_notes:
          'Painel consolidado de status de recondicionamento e exportação de histórico auditável.',
        released_at: '2026-11-20 11:00:00',
      },
    ],
  },
  {
    categorySlug: 'sistemas',
    name: 'CONTROLE DE REFUGO',
    slug: 'controle-de-refugo',
    icon: 'ClipboardList',
    description: 'Sistema de gerenciamento e controle de lançamentos de refugo.',
    long_description:
      'Plataforma web corporativa para registro padronizado de ocorrências de refugo, classificação de motivos, conferência de lotes e relatórios gerenciais.',
    publication_type: 'online',
    status: 'deploying',
    version: '0.9.4',
    access_url: '',
    is_published: 1,
    featured: 0,
    display_order: 5,
    history: [
      {
        version: '0.9.4',
        release_notes:
          'Estrutura inicial de lançamentos de refugo e módulo de validação em fase final de implantação.',
        released_at: '2026-12-01 08:30:00',
      },
    ],
  },
];
