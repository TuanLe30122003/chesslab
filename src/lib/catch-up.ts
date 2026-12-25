export type Outcome = "read" | "unclear" | "none";

interface Steps {
  pictures: () => Promise<Outcome>;
  card: () => Promise<void>;
}

const steps: Partial<Steps> = {};

async function catchUp(): Promise<Outcome> {
  const outcome = (await steps.pictures?.()) ?? "none";
  await steps.card?.();
  return outcome;
}

export function provideStep<Name extends keyof Steps>(
  name: Name,
  step: Steps[Name],
) {
  const target = window as Window & { chesslabCatchUp?: typeof catchUp };
  const announce = () => {
    if (steps.pictures && steps.card) target.chesslabCatchUp = catchUp;
    else delete target.chesslabCatchUp;
  };
  steps[name] = step;
  announce();
  return () => {
    if (steps[name] === step) delete steps[name];
    announce();
  };
}
