/** Libellés du catalogue d'icônes (`LC_LABELS.iconCatalog`) : une entrée par nom du registre, une par famille. */
export interface LcIconCatalogLabels {
  readonly families: Readonly<Record<string, string>>;
  readonly icons: Readonly<Record<string, string>>;
}

export const LC_ICON_CATALOG_LABELS_FR: LcIconCatalogLabels = {
  families: {
    water: 'Eau', electricity: 'Électricité', heating: 'Chauffage et air', building: 'Bâtiment', security: 'Sécurité',
    cleaning: 'Entretien', outdoor: 'Extérieur', general: 'Général', navigation: 'Navigation', status: 'États',
    people: 'Personnes', communication: 'Échanges', data: 'Données',
  },
  icons: {
    'droplet': 'Goutte', 'droplets': 'Gouttes', 'zap': 'Éclair', 'plug': 'Prise', 'lamp': 'Lampe',
    'flame': 'Flamme', 'thermometer': 'Thermomètre', 'wind': 'Vent', 'house': 'Maison', 'landmark': 'Monument',
    'building': 'Immeuble', 'building-2': 'Bâtiment', 'door-open': 'Porte ouverte', 'brick-wall': 'Mur', 'hammer': 'Marteau',
    'paint-roller': 'Rouleau de peinture', 'wrench': 'Clé', 'shield': 'Bouclier', 'shield-check': 'Bouclier validé',
    'siren': 'Sirène', 'lock': 'Cadenas fermé', 'lock-open': 'Cadenas ouvert', 'key-round': 'Clé de serrure',
    'sparkles': 'Étincelles', 'bug': 'Insecte', 'trash-2': 'Corbeille', 'tree-pine': 'Sapin', 'car': 'Voiture',
    'fence': 'Clôture', 'plus': 'Plus', 'minus': 'Moins', 'pencil': 'Crayon', 'copy': 'Copier', 'save': 'Enregistrer',
    'folder-open': 'Dossier ouvert', 'download': 'Télécharger', 'upload': 'Téléverser', 'search': 'Loupe',
    'search-x': 'Loupe barrée', 'funnel': 'Entonnoir', 'funnel-x': 'Entonnoir barré', 'settings': 'Réglages',
    'sliders-horizontal': 'Curseurs', 'eye': 'Œil', 'eye-off': 'Œil barré', 'rotate-ccw': 'Annuler', 'refresh-cw': 'Actualiser',
    'sun': 'Soleil', 'moon': 'Lune', 'sun-moon': 'Soleil et lune', 'monitor': 'Écran', 'calendar': 'Calendrier',
    'volume-2': 'Haut-parleur', 'chevron-down': 'Chevron bas', 'chevron-up': 'Chevron haut', 'chevron-left': 'Chevron gauche',
    'chevron-right': 'Chevron droit', 'arrow-up': 'Flèche haut', 'arrow-down': 'Flèche bas', 'arrow-up-down': 'Flèches haut et bas',
    'arrow-right': 'Flèche droite', 'arrow-right-left': 'Flèches gauche et droite', 'menu': 'Menu',
    'ellipsis-vertical': 'Trois points', 'grip-vertical': 'Poignée', 'external-link': 'Lien externe', 'log-in': 'Connexion',
    'log-out': 'Déconnexion', 'layout-dashboard': 'Tableau de bord', 'check': 'Coche', 'x': 'Croix', 'info': 'Information',
    'circle-check': 'Cercle validé', 'circle-alert': 'Cercle d\'alerte', 'triangle-alert': 'Triangle d\'alerte',
    'circle-x': 'Cercle barré', 'circle-help': 'Aide', 'circle-dashed': 'Cercle en pointillés', 'circle-off': 'Cercle désactivé', 'circle-minus': 'Cercle barré d\'un trait',
    'image-off': 'Image indisponible', 'play': 'Lecture', 'square': 'Arrêt', 'clock': 'Horloge', 'hourglass': 'Sablier',
    'timer': 'Minuteur', 'history': 'Historique', 'user': 'Personne', 'users': 'Personnes', 'user-plus': 'Personne ajoutée',
    'user-pen': 'Personne modifiée', 'user-x': 'Personne retirée', 'bell': 'Cloche', 'bell-off': 'Cloche barrée',
    'inbox': 'Boîte de réception', 'message-square': 'Message', 'send': 'Envoyer', 'mail': 'Courrier',
    'paperclip': 'Pièce jointe', 'image': 'Image', 'image-plus': 'Image ajoutée', 'file-text': 'Document',
    'table': 'Tableau', 'chart-line': 'Courbe', 'trending-up': 'Tendance à la hausse', 'trending-down': 'Tendance à la baisse',
    'activity': 'Activité', 'scale': 'Balance', 'calculator': 'Calculatrice', 'list': 'Liste', 'list-checks': 'Liste à cocher',
    'git-branch': 'Branche', 'git-commit-horizontal': 'Version',
  },
};

export const LC_ICON_CATALOG_LABELS_EN: LcIconCatalogLabels = {
  families: {
    water: 'Water', electricity: 'Electricity', heating: 'Heating and air', building: 'Building', security: 'Security',
    cleaning: 'Upkeep', outdoor: 'Outdoor', general: 'General', navigation: 'Navigation', status: 'Status',
    people: 'People', communication: 'Messaging', data: 'Data',
  },
  icons: {
    'droplet': 'Drop', 'droplets': 'Drops', 'zap': 'Lightning bolt', 'plug': 'Plug', 'lamp': 'Lamp',
    'flame': 'Flame', 'thermometer': 'Thermometer', 'wind': 'Wind', 'house': 'House', 'landmark': 'Landmark',
    'building': 'Apartment building', 'building-2': 'Building', 'door-open': 'Open door', 'brick-wall': 'Wall', 'hammer': 'Hammer',
    'paint-roller': 'Paint roller', 'wrench': 'Wrench', 'shield': 'Shield', 'shield-check': 'Verified shield',
    'siren': 'Siren', 'lock': 'Closed padlock', 'lock-open': 'Open padlock', 'key-round': 'Key',
    'sparkles': 'Sparkles', 'bug': 'Bug', 'trash-2': 'Trash can', 'tree-pine': 'Pine tree', 'car': 'Car',
    'fence': 'Fence', 'plus': 'Plus', 'minus': 'Minus', 'pencil': 'Pencil', 'copy': 'Copy', 'save': 'Save',
    'folder-open': 'Open folder', 'download': 'Download', 'upload': 'Upload', 'search': 'Magnifier',
    'search-x': 'Crossed magnifier', 'funnel': 'Funnel', 'funnel-x': 'Crossed funnel', 'settings': 'Settings',
    'sliders-horizontal': 'Sliders', 'eye': 'Eye', 'eye-off': 'Crossed eye', 'rotate-ccw': 'Undo', 'refresh-cw': 'Refresh',
    'sun': 'Sun', 'moon': 'Moon', 'sun-moon': 'Sun and moon', 'monitor': 'Screen', 'calendar': 'Calendar',
    'volume-2': 'Speaker', 'chevron-down': 'Chevron down', 'chevron-up': 'Chevron up', 'chevron-left': 'Chevron left',
    'chevron-right': 'Chevron right', 'arrow-up': 'Arrow up', 'arrow-down': 'Arrow down', 'arrow-up-down': 'Up and down arrows',
    'arrow-right': 'Arrow right', 'arrow-right-left': 'Left and right arrows', 'menu': 'Menu',
    'ellipsis-vertical': 'Three dots', 'grip-vertical': 'Handle', 'external-link': 'External link', 'log-in': 'Sign in',
    'log-out': 'Sign out', 'layout-dashboard': 'Dashboard', 'check': 'Check mark', 'x': 'Cross', 'info': 'Information',
    'circle-check': 'Verified circle', 'circle-alert': 'Alert circle', 'triangle-alert': 'Alert triangle',
    'circle-x': 'Crossed circle', 'circle-help': 'Help', 'circle-dashed': 'Dashed circle', 'circle-off': 'Disabled circle', 'circle-minus': 'Circle with a bar',
    'image-off': 'Image unavailable', 'play': 'Play', 'square': 'Stop', 'clock': 'Clock', 'hourglass': 'Hourglass',
    'timer': 'Timer', 'history': 'History', 'user': 'Person', 'users': 'People', 'user-plus': 'Person added',
    'user-pen': 'Person edited', 'user-x': 'Person removed', 'bell': 'Bell', 'bell-off': 'Crossed bell',
    'inbox': 'Inbox', 'message-square': 'Message', 'send': 'Send', 'mail': 'Mail',
    'paperclip': 'Attachment', 'image': 'Image', 'image-plus': 'Image added', 'file-text': 'Document',
    'table': 'Table', 'chart-line': 'Line chart', 'trending-up': 'Trending up', 'trending-down': 'Trending down',
    'activity': 'Activity', 'scale': 'Scale', 'calculator': 'Calculator', 'list': 'List', 'list-checks': 'Checklist',
    'git-branch': 'Branch', 'git-commit-horizontal': 'Version',
  },
};
