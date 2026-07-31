// Composant réutilisable pour afficher une ligne de séparation avec un texte central (ex: "Ou")
export function AuthDivider() {
  return (
    // Utilisation de flexbox pour aligner horizontalement les lignes et le texte
    <div className="flex items-center gap-4 py-1">
      {/* Ligne de séparation gauche : h-px définit une hauteur d'1 pixel */}
      <span className="h-px flex-1 bg-black/15" />
      
      {/* Texte central */}
      <span className="text-sm text-black/50">Ou</span>
      
      {/* Ligne de séparation droite : flex-1 permet de prendre tout l'espace disponible */}
      <span className="h-px flex-1 bg-black/15" />
    </div>
  )
}