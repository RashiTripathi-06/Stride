import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { FieldLabel, Textarea } from '@/components/ui/Input';
import { useStrideMutations } from '@/hooks/useStrideData';
import type { DailyReview } from '@/types/domain';

export function DailyReflectionCard({
  date,
  review,
}: {
  date: string;
  review: DailyReview | null;
}) {
  const mutations = useStrideMutations();
  const [wentWell, setWentWell] = useState(review?.went_well ?? '');
  const [struggledWith, setStruggledWith] = useState(review?.struggled_with ?? '');
  const [improveTomorrow, setImproveTomorrow] = useState(review?.improve_tomorrow ?? '');

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    await mutations.upsertReview.mutateAsync({
      date,
      went_well: wentWell.trim(),
      struggled_with: struggledWith.trim(),
      improve_tomorrow: improveTomorrow.trim(),
    });
  };

  return (
    <Card>
      <CardHeader
        title="Daily Reflection"
        subtitle="Optional end-of-day check-in"
      />
      <CardBody>
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <FieldLabel htmlFor="ref-well">What went well today?</FieldLabel>
              <Textarea
                id="ref-well"
                value={wentWell}
                onChange={(e) => setWentWell(e.target.value)}
                placeholder="Wins, concepts clicked..."
                className="min-h-[72px] text-xs"
              />
            </div>
            <div>
              <FieldLabel htmlFor="ref-struggle">What did I struggle with?</FieldLabel>
              <Textarea
                id="ref-struggle"
                value={struggledWith}
                onChange={(e) => setStruggledWith(e.target.value)}
                placeholder="Blockers, distractions..."
                className="min-h-[72px] text-xs"
              />
            </div>
            <div>
              <FieldLabel htmlFor="ref-improve">What should I improve tomorrow?</FieldLabel>
              <Textarea
                id="ref-improve"
                value={improveTomorrow}
                onChange={(e) => setImproveTomorrow(e.target.value)}
                placeholder="One concrete adjustment..."
                className="min-h-[72px] text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" size="sm" loading={mutations.upsertReview.isPending}>
              Save Reflection
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
