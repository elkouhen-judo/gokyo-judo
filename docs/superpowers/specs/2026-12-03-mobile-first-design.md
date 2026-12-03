# Mobile first — design

## Intention
L'app n'était pas pensée mobile d'abord (vérifié à 390×844 : en-têtes trop hauts, média sous la ligne de flottaison). Sur chaque page à média unique, la photo/vidéo prend tout l'écran ; on peut regarder la vidéo en plein écran et **revenir facilement au jeu**.

## Approches
- **A. Plein écran au lancement (retenu)** : photo bord à bord + ▶ ; tap → vraie vidéo plein écran (paysage auto sur Android).
- B. Vidéo en pleine largeur au centre d'un écran noir en portrait : vidéo trop petite. Écarté.

## Design
- Commun (≤ 640px) : pages bord à bord, safe-area, barre d'onglets en pilule conservée ; grands titres et intros masqués.
- Techniques : scène photo bord à bord sur la hauteur dispo (100dvh − contrôles − onglets), segments/famille/position/thème en surimpression en haut, kanji/nom/description en bas de la photo, contrôles ← Suivante ☰ juste dessous.
- Défi photo : sélecteur de mode compact, photo plein écran avec compteur en surimpression, « 👁 Révéler » ; après révélation, photo réduite + panneau (kanji, nom, famille, description, Je savais / À revoir) ; ▶ sur la photo lance la vidéo.
- Vidéo : tap ▶ → plein écran (Fullscreen API sur le document de l'iframe d'aperçu) + verrouillage paysage si possible ; bouton « ← Retour » toujours visible ; geste retour Android ; sortie automatique en fin de vidéo (API iframe YouTube) ; l'état du jeu est intact (aucun rechargement). Sans Fullscreen API (iPhone) : lecture sur place, plein écran via le lecteur YouTube.
- Listes (tirage examen, Référentiel) : en-tête compact d'une ligne.
- Paysage existant de la page Techniques inchangé.

## Vérification
Cadres de téléphone 390×844 dans Chrome (page `phones.html` locale) ; paysage tactile et iPhone à vérifier sur appareil.
