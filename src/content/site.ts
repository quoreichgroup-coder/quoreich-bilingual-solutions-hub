import type { Bi } from "@/lib/i18n";

/**
 * Website copy (French & English).
 * Only confirmed information belongs here — no invented clients, figures or certifications.
 */

export type ProductStatus = "available" | "pilot" | "underDevelopment" | "comingSoon";

export const productStatusLabel: Record<ProductStatus, Bi> = {
  available: { fr: "Disponible", en: "Available" },
  pilot: { fr: "Pilote", en: "Pilot" },
  underDevelopment: { fr: "En développement", en: "Under development" },
  comingSoon: { fr: "Bientôt disponible", en: "Coming soon" },
};

// TODO(confirm): public availability of QUOREICH EAM must be confirmed before launch.
export const eamStatus: ProductStatus = "underDevelopment";

export const nav = [
  { to: "/", label: { fr: "Accueil", en: "Home" } },
  { to: "/solutions", label: { fr: "Solutions", en: "Solutions" } },
  { to: "/training", label: { fr: "Formations", en: "Training" } },
  { to: "/needs-analysis", label: { fr: "Analyse des besoins", en: "Needs analysis" } },
  { to: "/services", label: { fr: "Services", en: "Services" } },
  { to: "/industries", label: { fr: "Secteurs", en: "Industries" } },
  { to: "/about", label: { fr: "À propos", en: "About us" } },
  { to: "/contact", label: { fr: "Contact", en: "Contact" } },
] as const;

export const ui = {
  talk: { fr: "Parlons de votre projet", en: "Let's talk" },
  learnMore: { fr: "En savoir plus", en: "Learn more" },
  requestDemo: { fr: "Demander une démo", en: "Request a demo" },
  contactSales: { fr: "Contacter l'équipe commerciale", en: "Contact sales" },
  explore: { fr: "Découvrir nos solutions", en: "Explore our solutions" },
  contactUs: { fr: "Nous contacter", en: "Contact us" },
  startConversation: { fr: "Démarrer une conversation", en: "Start a conversation" },
  status: { fr: "Statut", en: "Status" },
  menu: { fr: "Menu", en: "Menu" },
};

export type ExpertiseKey = "software" | "eam" | "erp" | "data" | "ai" | "consulting";

export const expertise: { key: ExpertiseKey; title: Bi; text: Bi; to: string }[] = [
  {
    key: "software",
    title: { fr: "Logiciels d'entreprise", en: "Enterprise software" },
    text: {
      fr: "Applications métier et plateformes conçues autour de vos processus.",
      en: "Business applications and platforms built around your processes.",
    },
    to: "/solutions",
  },
  {
    key: "eam",
    title: { fr: "Gestion des actifs (EAM)", en: "Enterprise asset management" },
    text: {
      fr: "Structurer la maintenance, suivre les équipements, gagner en fiabilité.",
      en: "Structure maintenance, track equipment and improve reliability.",
    },
    to: "/solutions/quoreich-eam",
  },
  {
    key: "erp",
    title: { fr: "ERP & intégration", en: "ERP & integration" },
    text: {
      fr: "Conseil, intégration et optimisation des processus de vos systèmes ERP.",
      en: "Consulting, integration and process optimisation for ERP systems.",
    },
    to: "/services",
  },
  {
    key: "data",
    title: { fr: "Données & analytique", en: "Data & analytics" },
    text: {
      fr: "Reporting opérationnel et tableaux de bord pour mieux décider.",
      en: "Operational reporting and dashboards for better decisions.",
    },
    to: "/solutions",
  },
  {
    key: "ai",
    title: { fr: "IA & automatisation", en: "AI & automation" },
    text: {
      fr: "IA appliquée et flux de travail automatisés, là où ils apportent de la valeur.",
      en: "Applied AI and automated workflows where they add real value.",
    },
    to: "/solutions",
  },
  {
    key: "consulting",
    title: { fr: "Conseil IT", en: "IT consulting" },
    text: {
      fr: "Accompagnement technique et modernisation de vos systèmes.",
      en: "Technical guidance and modernisation of your systems.",
    },
    to: "/services",
  },
];

export const industries: { key: string; title: Bi; text: Bi }[] = [
  {
    key: "mining",
    title: { fr: "Mines", en: "Mining" },
    text: {
      fr: "Disponibilité des engins, maintenance sur sites isolés, traçabilité des interventions.",
      en: "Equipment availability, maintenance on remote sites, traceable interventions.",
    },
  },
  {
    key: "manufacturing",
    title: { fr: "Industrie", en: "Manufacturing" },
    text: {
      fr: "Réduction des arrêts non planifiés et planification de la maintenance préventive.",
      en: "Fewer unplanned stops and structured preventive maintenance planning.",
    },
  },
  {
    key: "energy",
    title: { fr: "Énergie & services publics", en: "Energy & utilities" },
    text: {
      fr: "Gestion d'infrastructures réparties et suivi de la performance des installations.",
      en: "Managing distributed infrastructure and monitoring installation performance.",
    },
  },
  {
    key: "logistics",
    title: { fr: "Logistique", en: "Logistics" },
    text: {
      fr: "Visibilité sur les flottes, les entrepôts et les flux opérationnels.",
      en: "Visibility over fleets, warehouses and operational flows.",
    },
  },
  {
    key: "services",
    title: { fr: "Services professionnels", en: "Professional services" },
    text: {
      fr: "Digitalisation des processus internes et automatisation des tâches répétitives.",
      en: "Digitising internal processes and automating repetitive tasks.",
    },
  },
];

export const approach: { title: Bi; text: Bi }[] = [
  {
    title: { fr: "Découvrir", en: "Discover" },
    text: {
      fr: "Comprendre vos opérations, vos contraintes et vos objectifs.",
      en: "Understand your operations, constraints and goals.",
    },
  },
  {
    title: { fr: "Concevoir", en: "Design" },
    text: {
      fr: "Définir une solution adaptée et une feuille de route claire.",
      en: "Define a fitting solution and a clear roadmap.",
    },
  },
  {
    title: { fr: "Développer", en: "Develop" },
    text: {
      fr: "Construire par itérations, avec vos équipes dans la boucle.",
      en: "Build iteratively, with your teams in the loop.",
    },
  },
  {
    title: { fr: "Déployer", en: "Implement" },
    text: {
      fr: "Mettre en service, former les utilisateurs, migrer les données.",
      en: "Go live, train users and migrate data.",
    },
  },
  {
    title: { fr: "Accompagner", en: "Support" },
    text: {
      fr: "Assurer le suivi, la maintenance et l'amélioration continue.",
      en: "Provide follow-up, maintenance and continuous improvement.",
    },
  },
];

export const principles: { title: Bi; text: Bi }[] = [
  {
    title: { fr: "Technologie orientée métier", en: "Business-oriented technology" },
    text: {
      fr: "Chaque choix technique part d'un besoin opérationnel.",
      en: "Every technical choice starts from an operational need.",
    },
  },
  {
    title: { fr: "Solutions pragmatiques", en: "Practical solutions" },
    text: {
      fr: "Des outils utilisables au quotidien, sans complexité inutile.",
      en: "Tools people can use every day, without needless complexity.",
    },
  },
  {
    title: { fr: "Adaptabilité", en: "Adaptability" },
    text: {
      fr: "Des solutions qui s'ajustent à votre contexte et à votre croissance.",
      en: "Solutions that fit your context and grow with you.",
    },
  },
  {
    title: { fr: "Expertise technique", en: "Technical expertise" },
    text: {
      fr: "Logiciel, données, ERP et maintenance industrielle.",
      en: "Software, data, ERP and industrial maintenance.",
    },
  },
  {
    title: { fr: "Vision long terme", en: "Long-term thinking" },
    text: {
      fr: "Des architectures pensées pour durer et évoluer.",
      en: "Architectures designed to last and evolve.",
    },
  },
  {
    title: { fr: "Collaboration", en: "Customer-focused collaboration" },
    text: {
      fr: "Un travail main dans la main avec vos équipes.",
      en: "Working hand in hand with your teams.",
    },
  },
];

export const services: { title: Bi; text: Bi; points: Bi[] }[] = [
  {
    title: { fr: "Conseil IT", en: "IT consulting" },
    text: {
      fr: "Diagnostic de vos systèmes, choix technologiques et feuille de route de transformation.",
      en: "Assessment of your systems, technology choices and transformation roadmap.",
    },
    points: [
      { fr: "Audit de l'existant", en: "Current-state assessment" },
      { fr: "Architecture cible", en: "Target architecture" },
      { fr: "Feuille de route", en: "Roadmap" },
    ],
  },
  {
    title: { fr: "Développement logiciel", en: "Software development" },
    text: {
      fr: "Applications web et métier sur mesure, de la conception à la mise en production.",
      en: "Custom web and business applications, from design to production.",
    },
    points: [
      { fr: "Applications web", en: "Web applications" },
      { fr: "Portails métier", en: "Business portals" },
      { fr: "Intégrations API", en: "API integrations" },
    ],
  },
  {
    title: { fr: "Conseil & intégration ERP", en: "ERP consulting & integration" },
    text: {
      fr: "Paramétrage, intégration et optimisation des processus autour de votre ERP.",
      en: "Configuration, integration and process optimisation around your ERP.",
    },
    points: [
      { fr: "Analyse des processus", en: "Process analysis" },
      { fr: "Intégration des systèmes", en: "Systems integration" },
      { fr: "Accompagnement des utilisateurs", en: "User enablement" },
    ],
  },
  {
    title: { fr: "Ingénierie des données & analytique", en: "Data engineering & analytics" },
    text: {
      fr: "Collecte, structuration et visualisation de vos données opérationnelles.",
      en: "Collecting, structuring and visualising your operational data.",
    },
    points: [
      { fr: "Tableaux de bord", en: "Dashboards" },
      { fr: "Reporting automatisé", en: "Automated reporting" },
      { fr: "Qualité des données", en: "Data quality" },
    ],
  },
  {
    title: { fr: "Automatisation des processus", en: "Business process automation" },
    text: {
      fr: "Automatiser les tâches répétitives et fluidifier les validations.",
      en: "Automate repetitive tasks and streamline approvals.",
    },
    points: [
      { fr: "Flux de validation", en: "Approval workflows" },
      { fr: "IA appliquée", en: "Applied AI" },
      { fr: "Notifications intelligentes", en: "Smart notifications" },
    ],
  },
  {
    title: { fr: "Support technique", en: "Technical support" },
    text: {
      fr: "Maintenance applicative, assistance et amélioration continue.",
      en: "Application maintenance, assistance and continuous improvement.",
    },
    points: [
      { fr: "Maintenance corrective", en: "Corrective maintenance" },
      { fr: "Évolutions", en: "Enhancements" },
      { fr: "Assistance utilisateurs", en: "User assistance" },
    ],
  },
];

export const eamModules: { title: Bi; text: Bi }[] = [
  {
    title: { fr: "Gestion des équipements", en: "Equipment management" },
    text: {
      fr: "Fiche technique, historique et hiérarchie des équipements.",
      en: "Technical records, history and equipment hierarchy.",
    },
  },
  {
    title: { fr: "Postes techniques", en: "Functional locations" },
    text: {
      fr: "Structuration de vos sites et installations.",
      en: "Structure your sites and installations.",
    },
  },
  {
    title: { fr: "Avis de maintenance", en: "Maintenance notifications" },
    text: {
      fr: "Signalement et qualification des anomalies.",
      en: "Report and qualify anomalies.",
    },
  },
  {
    title: { fr: "Ordres de travail", en: "Work orders" },
    text: {
      fr: "Planification, exécution et clôture des interventions.",
      en: "Plan, execute and close interventions.",
    },
  },
  {
    title: { fr: "Maintenance préventive", en: "Preventive maintenance" },
    text: {
      fr: "Plans et gammes de maintenance récurrents.",
      en: "Recurring maintenance plans and task lists.",
    },
  },
  {
    title: { fr: "Analytique maintenance", en: "Maintenance analytics" },
    text: {
      fr: "Indicateurs de disponibilité et de coûts.",
      en: "Availability and cost indicators.",
    },
  },
];

export const eamChallenges: Bi[] = [
  {
    fr: "Historique des interventions dispersé entre fichiers et papier",
    en: "Intervention history scattered across spreadsheets and paper",
  },
  {
    fr: "Arrêts non planifiés difficiles à anticiper",
    en: "Unplanned downtime that is hard to anticipate",
  },
  {
    fr: "Peu de visibilité sur la charge et les coûts de maintenance",
    en: "Little visibility on maintenance workload and costs",
  },
  {
    fr: "Maintenance préventive suivie manuellement",
    en: "Preventive maintenance tracked manually",
  },
];

export const values: { title: Bi; text: Bi }[] = [
  {
    title: { fr: "Innovation", en: "Innovation" },
    text: {
      fr: "Chercher la meilleure solution, pas la plus à la mode.",
      en: "Seek the best solution, not the trendiest one.",
    },
  },
  {
    title: { fr: "Intégrité", en: "Integrity" },
    text: {
      fr: "Transparence sur ce que nous livrons et quand.",
      en: "Transparency about what we deliver and when.",
    },
  },
  {
    title: { fr: "Excellence", en: "Excellence" },
    text: { fr: "Un haut niveau d'exigence technique.", en: "High technical standards." },
  },
  {
    title: { fr: "Collaboration", en: "Collaboration" },
    text: {
      fr: "Construire avec nos clients, pas seulement pour eux.",
      en: "Build with our clients, not just for them.",
    },
  },
  {
    title: { fr: "Amélioration continue", en: "Continuous improvement" },
    text: {
      fr: "Apprendre et progresser à chaque projet.",
      en: "Learn and improve with every project.",
    },
  },
];
