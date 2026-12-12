import { render, screen } from '@testing-library/react';

import { Button } from './button';

describe('Button', () => {
  it('renders with text', () => {
    render(<Button>Keep reading</Button>);
    expect(screen.getByRole('button')).toHaveTextContent('Keep reading');
  });

  it('defaults to type="button" so it never submits a form by accident', () => {
    render(<Button>Save position</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });

  it('uses the primary fill for the primary variant', () => {
    render(<Button variant="primary">Paste moves</Button>);
    expect(screen.getByRole('button').className).toContain('bg-primary');
  });
});
