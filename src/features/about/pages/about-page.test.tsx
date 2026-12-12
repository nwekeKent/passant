import { screen } from '@testing-library/react';

import { renderWithProviders } from '@/test/render';

import { AboutPage } from './about-page';

describe('AboutPage', () => {
  it('renders the stack from the data hook', async () => {
    renderWithProviders(<AboutPage />);

    expect(await screen.findByText('TanStack Query')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
  });
});
