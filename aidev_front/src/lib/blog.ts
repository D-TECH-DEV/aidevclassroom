export type SectionArticle = {
  titre: string;
  paragraphes: string[];
  liste?: string[];
};

export type ArticleBlog = {
  slug: string;
  titre: string;
  description: string;
  categorie: string;
  datePublication: string;
  tempsLecture: string;
  motsCles: string[];
  introduction: string;
  sections: SectionArticle[];
};

export const ARTICLES_BLOG: ArticleBlog[] = [
  {
    slug: "coder-site-avec-ia-sans-faille-securite",
    titre: "Comment coder un site web avec l'IA sans faille de sécurité",
    description:
      "Guide pratique pour les développeurs en Côte d'Ivoire : éviter les pièges du vibe coding à l'aveugle, structurer son contexte et sécuriser son backend avant le déploiement.",
    categorie: "Sécurité & IA",
    datePublication: "2026-12-10",
    tempsLecture: "6 min",
    motsCles: [
      "coder un site avec l'IA sans faille de sécurité",
      "vibe coding méthodique",
      "sécurité application web IA",
      "formation développement web Côte d'Ivoire",
    ],
    introduction:
      "Générer des composants et des routes API en quelques secondes avec Claude Code, Cursor ou Gemini change radicalement la vitesse de livraison. Mais sans cadre d'ingénierie, l'IA reproduit vite des failles classiques : clés exposées, validation absente, permissions mal cloisonnées ou logique métier contournable côté client.",
    sections: [
      {
        titre: "1. Ne jamais laisser l'IA deviner l'architecture",
        paragraphes: [
          "L'erreur la plus fréquente consiste à demander directement à l'outil d'écrire une fonctionnalité complète sans lui donner les règles du projet. Un modèle de langage optimise pour ce qui compile vite, pas pour votre modèle de menaces.",
          "Avant la première ligne de code, définissez un document d'architecture clair : séparation stricte entre interface et API, schémas de validation des entrées (DTO), politique d'authentification et règles métier critiques.",
        ],
      },
      {
        titre: "2. Vérifier systématiquement 4 points critiques",
        paragraphes: [
          "À chaque génération de code backend ou frontend, imposez une revue ciblée sur les points qui cassent le plus souvent en production :",
        ],
        liste: [
          "Contrôle d'accès côté serveur : ne jamais faire confiance à un champ ou un rôle envoyé par le navigateur ; vérifier le JWT et les permissions sur chaque endpoint.",
          "Validation des montants et calculs : un prix ou un solde ne doit jamais venir du client, mais être recalculé en base de données sous transaction.",
          "Gestion des secrets : aucune clé API (Paystack, Resend, JWT) dans le code client ou dans Git.",
          "Protection contre l'injection et l'abus : requêtes paramétrées via ORM, limitation de débit (rate limiting) sur les routes sensibles et en-têtes HTTP sécurisés.",
        ],
      },
      {
        titre: "3. Passer de la génération à la vérification automatisée",
        paragraphes: [
          "Le vrai levier du développement assisté par IA n'est pas d'écrire plus vite, mais de tester et auditer plus rigoureusement. Exigez des tests unitaires sur les règles métier et des tests d'intégration sur les cas limites avant tout déploiement.",
          "C'est précisément cette discipline que nous pratiquons en présentiel lors des sessions AIDevClassroom à Yamoussoukro : chaque participant livre une application réelle, relue et sécurisée de bout en bout.",
        ],
      },
    ],
  },
  {
    slug: "formation-developpement-web-ia-yamoussoukro-yakro",
    titre:
      "Formation développement web et IA à Yamoussoukro (Yakro) : pourquoi le présentiel change tout",
    description:
      "Apprendre à coder avec l'intelligence artificielle à Yamoussoukro (Côte d'Ivoire) : comment un atelier intensif en présentiel avec mentorat accélère votre passage en production.",
    categorie: "Formation Yakro",
    datePublication: "2026-12-12",
    tempsLecture: "5 min",
    motsCles: [
      "Formation développement web Yamoussoukro",
      "Formation IA Yakro",
      "Atelier programmation web Yakro",
      "AIDevClassroom Yamoussoukro",
    ],
    introduction:
      "Entre tutoriels vidéo interminables et prompts copiés-collés sans comprendre, beaucoup de développeurs et d'étudiants en Côte d'Ivoire peinent à transformer leurs idées en projets déployés. À Yamoussoukro, le format intensif en présentiel apporte ce qui manque en ligne : la pratique encadrée sur un vrai livrable.",
    sections: [
      {
        titre: "Pourquoi apprendre le développement web avec l'IA en présentiel",
        paragraphes: [
          "Lorsque vous bloquez sur une erreur Docker, une configuration de base de données PostgreSQL ou un bug d'authentification, passer trois heures seul devant une vidéo fait perdre l'élan. En salle, un mentor identifie le blocage en deux minutes et vous explique le raisonnement.",
          "Vous apprenez aussi à collaborer avec d'autres développeurs de Yamoussoukro et d'Abidjan, à lire du code produit par un tiers et à défendre vos choix techniques.",
        ],
      },
      {
        titre: "Ce que vous construisez concrètement pendant le sprint",
        paragraphes: [
          "Chez AIDevClassroom, il n'y a pas de diapositives théoriques pendant des jours. Dès le démarrage, chaque participant travaille sur un projet concret, de la conception jusqu'au déploiement en ligne :",
        ],
        liste: [
          "Structuration d'un cahier des charges et de règles de code exploitables par l'IA.",
          "Développement d'une interface moderne, responsive et accessible.",
          "Mise en place d'un back-office d'administration et d'une base de données fiable.",
          "Intégration d'un chatbot IA utile et déploiement sur un nom de domaine réel.",
        ],
      },
      {
        titre: "Rejoindre la prochaine session à la Mairie de Yamoussoukro",
        paragraphes: [
          "Les places en présentiel sont volontairement limitées pour garantir un suivi individuel de qualité. Consultez le programme détaillé et les dates de la prochaine session directement sur AIDevClassroom.",
        ],
      },
    ],
  },
  {
    slug: "creer-portfolio-developpeur-chatbot-ia-cote-ivoire",
    titre:
      "Créer un portfolio développeur avec chatbot IA et back-office en Côte d'Ivoire",
    description:
      "Comment concevoir un portfolio développeur qui se démarque auprès des recruteurs et clients en Côte d'Ivoire grâce à une architecture propre et un assistant IA intégré.",
    categorie: "Architecture & Carrière",
    datePublication: "2026-12-15",
    tempsLecture: "5 min",
    motsCles: [
      "Créer un portfolio développeur avec chatbot IA",
      "Formation développeur Côte d'Ivoire",
      "portfolio développeur web",
      "AIDevClassroom",
    ],
    introduction:
      "Un simple CV PDF ou une page statique générée par un modèle ne suffit plus pour convaincre un recruteur tech ou un client. Pour prouver votre niveau d'ingénierie, votre portfolio doit lui-même démontrer votre maîtrise du frontend, du backend et de l'intégration IA.",
    sections: [
      {
        titre: "1. Aller au-delà de la vitrine statique",
        paragraphes: [
          "Un portfolio crédible présente vos projets avec le contexte technique, les contraintes résolues et des liens vérifiables. En y ajoutant un back-office sécurisé pour gérer vos réalisations et un formulaire de contact fiable, vous montrez que vous savez livrer un système complet.",
        ],
      },
      {
        titre: "2. Intégrer un chatbot IA utile et maîtrisé",
        paragraphes: [
          "Plutôt qu'un gadget générique, un assistant IA bien conçu sur votre portfolio répond aux questions des recruteurs sur votre parcours, vos compétences et votre disponibilité, tout en restant borné à vos vraies données.",
          "Cela implique de maîtriser la gestion des appels API côté serveur, le contrôle des coûts et la protection des clés d'accès.",
        ],
      },
      {
        titre: "3. Soigner la visibilité Google et le déploiement",
        paragraphes: [
          "Enfin, un projet qui reste sur localhost n'existe pas pour le marché. Apprendre à configurer le nom de domaine, le certificat HTTPS, les balises SEO et les données structurées permet à votre profil d'apparaître directement dans les recherches Google en Côte d'Ivoire.",
        ],
      },
    ],
  },
];

export function trouveArticleParSlug(slug: string): ArticleBlog | undefined {
  return ARTICLES_BLOG.find((a) => a.slug === slug);
}
