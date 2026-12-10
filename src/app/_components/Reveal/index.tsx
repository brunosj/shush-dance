'use client';

import {
  type HTMLMotionProps,
  motion,
  useInView,
  type UseInViewOptions,
  useReducedMotion,
} from 'motion/react';
import {
  type HTMLAttributes,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import {
  revealTransition,
  type RevealVariant,
  revealVariants,
  staggerContainer,
} from '../../../utilities/motion/reveal';

type RevealViewportAmount = number | 'some' | 'all';
type RevealViewportMargin = NonNullable<UseInViewOptions['margin']>;

type RevealViewportConfig = {
  amount: RevealViewportAmount;
  margin: RevealViewportMargin;
};

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** Delay in seconds before the reveal starts. */
  delay?: number;
  /**
   * How much of the element must be visible to trigger.
   * Omit for a mobile/desktop-aware default.
   */
  amount?: RevealViewportAmount;
  /** Only animate the first time it enters the viewport. */
  once?: boolean;
  variant?: RevealVariant;
  /**
   * When true, children that are also `Reveal`/`motion` items can stagger
   * via `staggerContainer` parent variants.
   */
  stagger?: boolean;
  /** Animate on mount instead of waiting for scroll (heroes, above-fold). */
  immediate?: boolean;
} & Omit<
  HTMLMotionProps<'div'>,
  | 'children'
  | 'initial'
  | 'animate'
  | 'whileInView'
  | 'variants'
  | 'viewport'
  | 'ref'
>;

const MD_MIN_WIDTH_QUERY = '(min-width: 768px)';

const desktopViewport = {
  amount: 0.1,
  margin: '0px 0px 12% 0px',
} as const satisfies RevealViewportConfig;

const mobileViewport = {
  amount: 'some',
  margin: '0px 0px 25% 0px',
} as const satisfies RevealViewportConfig;

function getViewportForWidth(isDesktop: boolean): RevealViewportConfig {
  return isDesktop ? desktopViewport : mobileViewport;
}

function canObserveInView(): boolean {
  return typeof IntersectionObserver !== 'undefined';
}

type MediaQueryListLegacy = MediaQueryList & {
  addListener?: (listener: (event: MediaQueryListEvent) => void) => void;
  removeListener?: (listener: (event: MediaQueryListEvent) => void) => void;
};

function subscribeMediaQuery(
  mediaQuery: MediaQueryList,
  sync: () => void,
): () => void {
  const legacy = mediaQuery as MediaQueryListLegacy;

  if (typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', sync);
    return () => mediaQuery.removeEventListener('change', sync);
  }

  if (typeof legacy.addListener === 'function') {
    legacy.addListener(sync);
    return () => legacy.removeListener?.(sync);
  }

  return () => {};
}

type RevealItemProps = {
  children: ReactNode;
  className?: string;
  variant?: RevealVariant;
} & Omit<HTMLMotionProps<'div'>, 'children' | 'variants' | 'ref'>;

/**
 * Child of a staggered `<Reveal stagger>`. Does not observe the viewport —
 * the parent drives when the group becomes visible.
 */
export function RevealItem({
  children,
  className,
  variant = 'fadeUp',
  ...rest
}: RevealItemProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <div
        className={className}
        {...(rest as unknown as HTMLAttributes<HTMLDivElement>)}
      >
        {children}
      </div>
    );
  }

  return (
    <motion.div
      className={className}
      variants={revealVariants[variant]}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/**
 * Scroll reveal / fade-in wrapper (motion.dev).
 *
 * @example
 * <Reveal>…</Reveal>
 * <Reveal variant="fadeIn" delay={0.1}>…</Reveal>
 * <Reveal immediate variant="fadeUp">hero copy</Reveal>
 * <Reveal stagger>
 *   <RevealItem>one</RevealItem>
 *   <RevealItem>two</RevealItem>
 * </Reveal>
 */
export function Reveal({
  amount,
  children,
  className,
  delay = 0,
  once = true,
  variant = 'fadeUp',
  stagger = false,
  immediate = false,
  ...rest
}: RevealProps) {
  const prefersReducedMotion = useReducedMotion();
  const [supportsInView, setSupportsInView] = useState(true);

  useLayoutEffect(() => {
    if (!canObserveInView()) {
      setSupportsInView(false);
    }
  }, []);

  if (prefersReducedMotion || !supportsInView) {
    return (
      <div
        className={className}
        {...(rest as unknown as HTMLAttributes<HTMLDivElement>)}
      >
        {children}
      </div>
    );
  }

  return (
    <RevealMotion
      amount={amount}
      className={className}
      delay={delay}
      immediate={immediate}
      once={once}
      stagger={stagger}
      variant={variant}
      {...rest}
    >
      {children}
    </RevealMotion>
  );
}

function RevealMotion({
  amount,
  children,
  className,
  delay = 0,
  once = true,
  variant = 'fadeUp',
  stagger = false,
  immediate = false,
  ...rest
}: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [responsiveViewport, setResponsiveViewport] =
    useState<RevealViewportConfig>(mobileViewport);

  useLayoutEffect(() => {
    if (amount !== undefined) return;

    const mediaQuery = window.matchMedia(MD_MIN_WIDTH_QUERY);
    const sync = () =>
      setResponsiveViewport(getViewportForWidth(mediaQuery.matches));

    sync();
    return subscribeMediaQuery(mediaQuery, sync);
  }, [amount]);

  const viewportAmount = amount ?? responsiveViewport.amount;
  const viewportMargin = responsiveViewport.margin;

  const isInView = useInView(ref, {
    amount: viewportAmount,
    margin: viewportMargin,
    once,
  });

  const active = immediate || isInView;
  const variants = stagger ? staggerContainer : revealVariants[variant];

  return (
    <motion.div
      ref={ref}
      animate={active ? 'visible' : 'hidden'}
      className={className}
      initial="hidden"
      transition={{ ...revealTransition, delay }}
      variants={variants}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
