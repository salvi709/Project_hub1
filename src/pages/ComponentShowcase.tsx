import React from 'react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { 
  ArrowRight, 
  CheckCircle, 
  AlertCircle, 
  Info, 
  Zap,
  Heart,
  Star,
  Trash2
} from 'lucide-react';

/**
 * ComponentShowcase
 * 
 * A visual reference page demonstrating all monochrome components
 * and design patterns in ProjectFlow.
 * 
 * This page is NOT part of the main application navigation.
 * Access it directly at: http://localhost:3000/showcase
 */
export const ComponentShowcase: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto space-y-12 pb-12">
      {/* Header */}
      <div className="mb-12">
        <h1 className="text-4xl font-bold text-[var(--pf-text-primary)] mb-3">
          Monochrome Design System
        </h1>
        <p className="text-lg text-[var(--pf-text-secondary)]">
          A complete reference of ProjectFlow's premium monochrome components
        </p>
      </div>

      {/* Color Palette */}
      <section>
        <h2 className="text-2xl font-bold text-[var(--pf-text-primary)] mb-6">
          Color Palette
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { name: 'Black Primary', var: '--pf-black-primary', hex: '#111111' },
            { name: 'Charcoal', var: '--pf-charcoal', hex: '#1A1A1A' },
            { name: 'Dark Grey', var: '--pf-grey-dark', hex: '#262626' },
            { name: 'Medium Grey', var: '--pf-grey-medium', hex: '#737373' },
            { name: 'Light Grey', var: '--pf-grey-light', hex: '#A3A3A3' },
            { name: 'Border Grey', var: '--pf-border-grey', hex: '#D4D4D4' },
            { name: 'Surface Light', var: '--pf-surface-light', hex: '#F5F5F5' },
            { name: 'Off-white', var: '--pf-off-white', hex: '#FAFAFA' },
            { name: 'Pure White', var: '--pf-pure-white', hex: '#FFFFFF' },
          ].map((color) => (
            <div key={color.name} className="space-y-2">
              <div
                className="h-20 rounded-lg border border-[var(--pf-border-default)]"
                style={{ backgroundColor: `var(${color.var})` }}
              />
              <div>
                <p className="text-sm font-semibold text-[var(--pf-text-primary)]">
                  {color.name}
                </p>
                <p className="text-xs font-mono text-[var(--pf-text-muted)]">
                  {color.hex}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Buttons */}
      <section>
        <h2 className="text-2xl font-bold text-[var(--pf-text-primary)] mb-6">
          Buttons
        </h2>
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-6">
              {/* Primary */}
              <div>
                <h3 className="text-sm font-semibold text-[var(--pf-text-secondary)] mb-3">
                  Primary
                </h3>
                <div className="flex flex-wrap gap-3">
                  <Button variant="primary" size="sm">Small</Button>
                  <Button variant="primary" size="md">Medium</Button>
                  <Button variant="primary" size="lg">Large</Button>
                  <Button variant="primary" size="md">
                    With Icon <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Secondary */}
              <div>
                <h3 className="text-sm font-semibold text-[var(--pf-text-secondary)] mb-3">
                  Secondary
                </h3>
                <div className="flex flex-wrap gap-3">
                  <Button variant="secondary" size="sm">Small</Button>
                  <Button variant="secondary" size="md">Medium</Button>
                  <Button variant="secondary" size="lg">Large</Button>
                  <Button variant="secondary" size="md">
                    <CheckCircle className="mr-2 h-4 w-4" /> With Icon
                  </Button>
                </div>
              </div>

              {/* Outline */}
              <div>
                <h3 className="text-sm font-semibold text-[var(--pf-text-secondary)] mb-3">
                  Outline
                </h3>
                <div className="flex flex-wrap gap-3">
                  <Button variant="outline" size="sm">Small</Button>
                  <Button variant="outline" size="md">Medium</Button>
                  <Button variant="outline" size="lg">Large</Button>
                </div>
              </div>

              {/* Ghost */}
              <div>
                <h3 className="text-sm font-semibold text-[var(--pf-text-secondary)] mb-3">
                  Ghost
                </h3>
                <div className="flex flex-wrap gap-3">
                  <Button variant="ghost" size="sm">Small</Button>
                  <Button variant="ghost" size="md">Medium</Button>
                  <Button variant="ghost" size="lg">Large</Button>
                </div>
              </div>

              {/* Subtle */}
              <div>
                <h3 className="text-sm font-semibold text-[var(--pf-text-secondary)] mb-3">
                  Subtle
                </h3>
                <div className="flex flex-wrap gap-3">
                  <Button variant="subtle" size="sm">Small</Button>
                  <Button variant="subtle" size="md">Medium</Button>
                  <Button variant="subtle" size="lg">Large</Button>
                </div>
              </div>

              {/* Destructive */}
              <div>
                <h3 className="text-sm font-semibold text-[var(--pf-text-secondary)] mb-3">
                  Destructive
                </h3>
                <div className="flex flex-wrap gap-3">
                  <Button variant="destructive" size="sm">
                    <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                  </Button>
                  <Button variant="destructive" size="md">
                    <Trash2 className="mr-2 h-4 w-4" /> Delete
                  </Button>
                  <Button variant="destructive" size="lg">
                    <Trash2 className="mr-2 h-4 w-4" /> Delete
                  </Button>
                </div>
              </div>

              {/* Icon Only */}
              <div>
                <h3 className="text-sm font-semibold text-[var(--pf-text-secondary)] mb-3">
                  Icon Only
                </h3>
                <div className="flex flex-wrap gap-3">
                  <Button variant="primary" size="icon">
                    <Heart className="h-4 w-4" />
                  </Button>
                  <Button variant="secondary" size="icon">
                    <Star className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="icon">
                    <Info className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon">
                    <Zap className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Cards */}
      <section>
        <h2 className="text-2xl font-bold text-[var(--pf-text-primary)] mb-6">
          Cards
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Basic Card</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-[var(--pf-text-secondary)]">
                This is a basic card with a header and content area.
              </p>
            </CardContent>
          </Card>

          <Card className="hover:-translate-y-1 transition-transform cursor-pointer">
            <CardHeader>
              <CardTitle>Hover Card</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-[var(--pf-text-secondary)]">
                This card has a hover lift effect. Hover over it!
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 border-[var(--pf-primary)]">
            <CardHeader>
              <CardTitle>Highlighted Card</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-[var(--pf-text-secondary)]">
                This card has a stronger border for emphasis.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Inputs */}
      <section>
        <h2 className="text-2xl font-bold text-[var(--pf-text-primary)] mb-6">
          Inputs
        </h2>
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-4 max-w-md">
              <div>
                <label className="block text-sm font-medium text-[var(--pf-text-primary)] mb-2">
                  Default Input
                </label>
                <Input placeholder="Enter text..." />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--pf-text-primary)] mb-2">
                  With Value
                </label>
                <Input defaultValue="Sample text" />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--pf-text-primary)] mb-2">
                  Disabled Input
                </label>
                <Input placeholder="Disabled..." disabled />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--pf-text-primary)] mb-2">
                  Email Input
                </label>
                <Input type="email" placeholder="email@example.com" />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--pf-text-primary)] mb-2">
                  Number Input
                </label>
                <Input type="number" placeholder="42" />
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Typography */}
      <section>
        <h2 className="text-2xl font-bold text-[var(--pf-text-primary)] mb-6">
          Typography
        </h2>
        <Card>
          <CardContent className="pt-6 space-y-4">
            <div>
              <h1 className="text-4xl font-bold text-[var(--pf-text-primary)]">
                Heading 1
              </h1>
              <p className="text-xs text-[var(--pf-text-muted)] mt-1">
                36px / 2.25rem
              </p>
            </div>

            <div>
              <h2 className="text-3xl font-bold text-[var(--pf-text-primary)]">
                Heading 2
              </h2>
              <p className="text-xs text-[var(--pf-text-muted)] mt-1">
                30px / 1.875rem
              </p>
            </div>

            <div>
              <h3 className="text-2xl font-semibold text-[var(--pf-text-primary)]">
                Heading 3
              </h3>
              <p className="text-xs text-[var(--pf-text-muted)] mt-1">
                24px / 1.5rem
              </p>
            </div>

            <div>
              <h4 className="text-xl font-semibold text-[var(--pf-text-primary)]">
                Heading 4
              </h4>
              <p className="text-xs text-[var(--pf-text-muted)] mt-1">
                20px / 1.25rem
              </p>
            </div>

            <div>
              <p className="text-base text-[var(--pf-text-primary)]">
                Body text primary — 16px / 1rem
              </p>
            </div>

            <div>
              <p className="text-base text-[var(--pf-text-secondary)]">
                Body text secondary — 16px / 1rem
              </p>
            </div>

            <div>
              <p className="text-sm text-[var(--pf-text-muted)]">
                Small text muted — 14px / 0.875rem
              </p>
            </div>

            <div>
              <p className="text-xs text-[var(--pf-text-muted)]">
                Extra small text — 12px / 0.75rem
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Status Colors */}
      <section>
        <h2 className="text-2xl font-bold text-[var(--pf-text-primary)] mb-6">
          Status Colors
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-[var(--pf-status-success)]">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--pf-status-success-bg)]">
                  <CheckCircle className="h-5 w-5 text-[var(--pf-status-success)]" />
                </div>
                <h3 className="font-semibold text-[var(--pf-text-primary)]">
                  Success
                </h3>
              </div>
              <p className="text-sm text-[var(--pf-text-secondary)]">
                Used for completed tasks and positive states
              </p>
            </CardContent>
          </Card>

          <Card className="border-[var(--pf-status-warning)]">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--pf-status-warning-bg)]">
                  <AlertCircle className="h-5 w-5 text-[var(--pf-status-warning)]" />
                </div>
                <h3 className="font-semibold text-[var(--pf-text-primary)]">
                  Warning
                </h3>
              </div>
              <p className="text-sm text-[var(--pf-text-secondary)]">
                Used for caution and pending states
              </p>
            </CardContent>
          </Card>

          <Card className="border-[var(--pf-status-error)]">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--pf-status-error-bg)]">
                  <AlertCircle className="h-5 w-5 text-[var(--pf-status-error)]" />
                </div>
                <h3 className="font-semibold text-[var(--pf-text-primary)]">
                  Error
                </h3>
              </div>
              <p className="text-sm text-[var(--pf-text-secondary)]">
                Used for errors and destructive actions
              </p>
            </CardContent>
          </Card>

          <Card className="border-[var(--pf-status-info)]">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--pf-status-info-bg)]">
                  <Info className="h-5 w-5 text-[var(--pf-status-info)]" />
                </div>
                <h3 className="font-semibold text-[var(--pf-text-primary)]">
                  Info
                </h3>
              </div>
              <p className="text-sm text-[var(--pf-text-secondary)]">
                Used for informational messages
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Shadows */}
      <section>
        <h2 className="text-2xl font-bold text-[var(--pf-text-primary)] mb-6">
          Shadow Scale
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          {[
            { name: 'XS', var: 'shadow-[var(--pf-shadow-xs)]' },
            { name: 'SM', var: 'shadow-[var(--pf-shadow-sm)]' },
            { name: 'MD', var: 'shadow-[var(--pf-shadow-md)]' },
            { name: 'LG', var: 'shadow-[var(--pf-shadow-lg)]' },
            { name: 'XL', var: 'shadow-[var(--pf-shadow-xl)]' },
          ].map((shadow) => (
            <div key={shadow.name}>
              <div
                className={`h-24 rounded-xl bg-[var(--pf-card-bg)] border border-[var(--pf-border-subtle)] ${shadow.var} flex items-center justify-center`}
              >
                <span className="text-sm font-semibold text-[var(--pf-text-muted)]">
                  {shadow.name}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
