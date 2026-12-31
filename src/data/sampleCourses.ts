import type { CourseDoc } from "../types";

export const HERO_IMAGE = "/src/assets/images/hero_study_workspace_1798485701285.jpg";

export const SAMPLE_COURSE_SEEDS: Array<
  Omit<CourseDoc, "id" | "ownerId" | "profileId" | "createdAt" | "updatedAt">
> = [
  {
    title: "Réseaux de neurones artificiels",
    subject: "Intelligence artificielle",
    chapter: "Chapitre 1 — Fondamentaux",
    collectionName: "Examen final",
    level: "Licence / Formation IA",
    language: "Français",
    durationMin: 18,
    analysisStatus: "terminé",
    favorite: true,
    tags: ["examen", "important"],
    topics: ["Perceptron", "Activation", "Rétropropagation", "Descente de gradient"],
    coverImage: "/src/assets/images/course_neural_networks_1798485701251.jpg",
    preset3D: "neural",
    nextReviewAt: new Date().toISOString().slice(0, 10),
    reviewIntervalDays: 1,
    personalNotes: "Bien revoir la différence entre paramètres appris (w, b) et hyperparamètres (η).",
    sections: [
      {
        title: "Architecture en couches",
        summary: "Organisation en couche d'entrée, couches cachées et couche de sortie.",
        keyTerms: ["Couche d'entrée", "Couches cachées", "Couche de sortie"],
        formulas: [],
        content:
          "Couche d'entrée (Input) : reçoit les caractéristiques numériques. Couches cachées (Hidden layers) : combinent progressivement ces caractéristiques pour extraire des représentations abstraites. Couche de sortie (Output) : produit la prédiction finale.",
      },
      {
        title: "Le neurone artificiel (Perceptron)",
        summary: "Calcul de la somme pondérée suivie d'une fonction d'activation non linéaire.",
        keyTerms: ["Poids", "Biais", "ReLU", "Sigmoïde", "Softmax"],
        formulas: ["z = Σ(w_i * x_i) + b", "ReLU(z) = max(0, z)"],
        content:
          "Chaque neurone calcule z = Σ(w_i * x_i) + b puis applique une fonction d'activation non linéaire f(z) telle que ReLU, Sigmoïde ou Softmax. Sans non-linéarité, empiler plusieurs couches équivaudrait à une simple transformation linéaire.",
      },
      {
        title: "Fonction de coût & Rétropropagation",
        summary: "Mesure de l'erreur et mise à jour des poids par descente de gradient.",
        keyTerms: ["Fonction de perte", "Rétropropagation", "Gradient", "Taux d'apprentissage"],
        formulas: ["w ← w - η * ∂L/∂w"],
        content:
          "On mesure l'écart entre la prédiction ŷ et la vraie valeur y via une fonction de perte (MSE ou entropie croisée). La rétropropagation applique la règle de dérivation en chaîne pour calculer le gradient de la perte par rapport à chaque poids. La descente de gradient met ensuite à jour : w ← w - η * ∂L/∂w.",
      },
    ],
    content: `Un réseau de neurones artificiels est un modèle mathématique inspiré du cerveau humain permettant d'apprendre des motifs complexes à partir de données.

1. Architecture en couches
- Couche d'entrée (Input) : reçoit les caractéristiques numériques (pixels d'une image, mots vectorisés, mesures).
- Couches cachées (Hidden layers) : combinent progressivement ces caractéristiques pour extraire des représentations abstraites.
- Couche de sortie (Output) : produit la prédiction finale (probabilité de classe ou valeur continue).

2. Le neurone artificiel (Perceptron)
Chaque neurone calcule une somme pondérée de ses entrées ajoutée à un biais : z = Σ(w_i * x_i) + b.
Puis il applique une fonction d'activation non linéaire f(z), telle que ReLU(z) = max(0, z), Sigmoïde ou Softmax. Sans non-linéarité, empiler plusieurs couches équivaudrait à une simple transformation linéaire.

3. Apprentissage : Fonction de coût & Rétropropagation
On mesure l'écart entre la prédiction ŷ et la vraie valeur y via une fonction de perte (MSE pour la régression, entropie croisée pour la classification).
La rétropropagation (Backpropagation) applique la règle de dérivation en chaîne pour calculer le gradient de la perte par rapport à chaque poids w_i.
La descente de gradient met ensuite à jour les poids : w ← w - η * ∂L/∂w, où η est le taux d'apprentissage (learning rate).`,
  },
  {
    title: "Réplication de l'ADN",
    subject: "Biologie moléculaire",
    chapter: "Chapitre 2 — Génome",
    collectionName: "Révisions semestre",
    level: "Licence Sciences",
    language: "Français",
    durationMin: 15,
    analysisStatus: "terminé",
    favorite: false,
    tags: ["à revoir"],
    topics: ["Double hélice", "Hélicase", "ADN polymérase", "Semi-conservatif"],
    coverImage: "/src/assets/images/course_dna_replication_1798485701360.jpg",
    preset3D: "dna",
    nextReviewAt: new Date().toISOString().slice(0, 10),
    reviewIntervalDays: 1,
    personalNotes: "",
    sections: [
      {
        title: "Modèle semi-conservatif",
        summary: "Conservation d'un brin parental dans chaque nouvelle molécule.",
        keyTerms: ["Adénine", "Thymine", "Guanine", "Cytosine"],
        formulas: ["A = T", "G = C"],
        content:
          "Chaque nouvelle molécule d'ADN est constituée d'un brin parental conservé et d'un brin néosynthétisé complémentaire (A-T, G-C).",
      },
      {
        title: "Enzymes clés de la fourche de réplication",
        summary: "Rôles coordonnés de l'hélicase, primase, polymérase et ligase.",
        keyTerms: ["Hélicase", "Primase", "ADN polymérase III", "Ligase"],
        formulas: ["Sens de synthèse : 5' → 3'"],
        content:
          "Hélicase ouvre la double hélice. Primase synthétise les amorces d'ARN. ADN polymérase III allonge dans le sens 5'→3'. Ligase soude les fragments d'Okazaki.",
      },
    ],
    content: `La réplication de l'ADN est le mécanisme biologique par lequel une cellule copie fidèlement son génome avant de se diviser.

1. Modèle semi-conservatif
Chaque nouvelle molécule d'ADN est constituée d'un brin parental conservé et d'un brin néosynthétisé complémentaire. La complémentarité des bases est stricte : Adénine (A) s'apparie avec Thymine (T), Guanine (G) avec Cytosine (C).

2. Enzymes clés de la fourche de réplication
- Hélicase : ouvre la double hélice en rompant les liaisons hydrogène entre les bases.
- Primase : synthétise de courtes amorces d'ARN indispensables au démarrage.
- ADN polymérase III : allonge le nouveau brin exclusivement dans le sens 5' → 3'.
- Ligase : soude les fragments d'Okazaki sur le brin retardé.

3. Brin avancé vs brin retardé
Les deux brins étant antiparallèles, la synthèse se fait en continu sur le brin avancé et de façon discontinue (fragments d'Okazaki) sur le brin retardé.`,
  },
  {
    title: "Lois de Newton et mécanique orbitale",
    subject: "Physique",
    chapter: "Chapitre 3 — Gravitation",
    collectionName: "Examen final",
    level: "Université / Licence",
    language: "Français",
    durationMin: 16,
    analysisStatus: "terminé",
    favorite: false,
    tags: ["devoir", "important"],
    topics: ["Gravitation", "Vecteur vitesse", "Force centripète", "Lois de Kepler"],
    coverImage: "/src/assets/images/course_orbital_mechanics_1798485702142.jpg",
    preset3D: "orbital",
    nextReviewAt: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    reviewIntervalDays: 2,
    personalNotes: "",
    sections: [
      {
        title: "Force de gravitation universelle",
        summary: "Attraction inversement proportionnelle au carré de la distance.",
        keyTerms: ["Constante G", "Masse", "Distance"],
        formulas: ["F = G · (M · m) / r²"],
        content:
          "Deux corps de masses M et m séparés par une distance r s'attirent avec une force F = G · (M · m) / r², dirigée vers le centre du corps attracteur.",
      },
      {
        title: "Orbite circulaire et équilibre dynamique",
        summary: "Vitesse orbitale indépendante de la masse du satellite.",
        keyTerms: ["Accélération centripète", "Vitesse tangentielle", "Kepler"],
        formulas: ["v = √(G · M / r)", "T² / r³ = 4π² / (G · M)"],
        content:
          "En orbite circulaire : m·v²/r = G·M·m/r², d'où v = √(G·M/r). Le satellite possède une vitesse tangentielle perpendiculaire à l'accélération gravitationnelle.",
      },
    ],
    content: `La mécanique orbitale applique les lois de Newton à la gravitation universelle pour décrire le mouvement des planètes et des satellites.

1. Force de gravitation universelle
Deux corps de masses M et m séparés par une distance r s'attirent avec une force F = G · (M · m) / r², dirigée vers le centre du corps attracteur.

2. Deuxième loi de Newton et orbite circulaire
Pour un satellite en orbite circulaire de rayon r autour d'une planète de masse M :
F = m · v² / r = G · M · m / r².
On en déduit la vitesse orbitale : v = √(G · M / r).

3. Équilibre dynamique
Le satellite ne tombe pas sur la planète car sa vitesse tangentielle est perpendiculaire à l'accélération gravitationnelle radiale : il « tombe en permanence » autour de la courbure de l'astre.`,
  },
];
