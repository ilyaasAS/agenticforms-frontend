import { useNavigate } from 'react-router-dom'
import { toUserFacingErrorMessage } from '../../../api/client'
import { useFormEditor } from '../forms/FormEditorContext'
import {
  NativeSchedulingSetupFlow,
  buildSchedulingMeta,
} from '../../builder/scheduling'

type SchedulingFlowProps = {
  onClose: () => void
}

export function SchedulingFlow({ onClose }: SchedulingFlowProps) {
  const navigate = useNavigate()
  const { createFormOnApi } = useFormEditor()

  return (
    <NativeSchedulingSetupFlow
      onClose={onClose}
      onComplete={(result) => {
        const pages = [
          {
            id: 'scheduling',
            type: 'scheduling' as const,
            title: result.eventName,
            description: buildSchedulingMeta({
              provider: 'native',
              durationLabel: result.durationLabel,
              timezone: 'Europe/Paris',
              eventName: result.eventName,
              slug: result.slug,
              meetingType: result.meetingType,
              location: result.location,
              locationType: result.locationType,
              organizer: result.organizer,
              organizerId: result.organizerId,
              hosts: result.hosts,
              additionalHostId: result.additionalHostId,
              roundRobinHosts: result.roundRobinHosts,
              linked: true,
            }),
            questions: [],
          },
          {
            id: 'ending',
            type: 'ending' as const,
            title: 'Confirmation',
            description: 'Votre rendez-vous est confirmé. Merci !',
            questions: [],
          },
        ]

        void createFormOnApi({
          title: result.eventName,
          themeId: 'light',
          prompt_ia: `Planification native (${result.durationLabel})`,
          id_agent: 1,
          pages,
        })
          .then((form) => {
            onClose()
            navigate(`/dashboard/forms/${form.id_form}/edit?rename=1&agent=1`)
          })
          .catch((err) => {
            window.alert(toUserFacingErrorMessage(err))
          })
      }}
    />
  )
}

export type { SchedulingMeetingType } from '../../builder/scheduling'
