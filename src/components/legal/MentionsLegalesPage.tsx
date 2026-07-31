import { Link } from 'react-router-dom'
import { LegalLayout } from './LegalLayout'

// Page dédiée aux mentions légales obligatoires
export function MentionsLegalesPage() {
  return (
    <LegalLayout title="Mentions Légales">
      {/* Informations sur l'identité de l'éditeur */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">Éditeur du site</h2>
        <p>
          AgenticForms
          <br />
          Société en cours d&apos;immatriculation
          <br />
          Email : contact@agenticforms.com
        </p>
      </section>

      {/* Identité du directeur de publication */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">Directeur de la publication</h2>
        <p>Le représentant légal d&apos;AgenticForms.</p>
      </section>

      {/* Informations sur l'hébergeur du service */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">Hébergement</h2>
        <p>
          Le site est hébergé par un prestataire conforme aux exigences de sécurité et de
          disponibilité applicables aux services numériques.
        </p>
      </section>

      {/* Avertissement sur les droits d'auteur */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">Propriété intellectuelle</h2>
        <p>
          Toute reproduction, représentation ou exploitation non autorisée du contenu du site est
          interdite et constitue une contrefaçon sanctionnée par le Code de la propriété
          intellectuelle.
        </p>
      </section>

      {/* Renvoi vers la gestion des données personnelles */}
      <section>
        <h2 className="text-xl font-semibold text-slate-900">Données personnelles</h2>
        <p>
          Pour en savoir plus sur le traitement de vos données, consultez notre{' '}
          <Link to="/privacy" className="text-[#2563eb] underline-offset-2 hover:underline">
            Politique de confidentialité
          </Link>
          .
        </p>
      </section>
    </LegalLayout>
  )
}