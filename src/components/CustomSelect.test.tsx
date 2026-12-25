import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import type { GrowthStatus } from '../utils/growthScore';
import { CustomSelect } from './CustomSelect';
import { StatusMultiSelect } from './StatusMultiSelect';

describe('CustomSelect', () => {
  it('supports keyboard navigation, selection, Escape, and click-outside', async () => {
    const user = userEvent.setup();

    function Wrapper() {
      const [value, setValue] = useState('all');
      return (
        <div>
          <button type="button">Outside target</button>
          <CustomSelect
            label="Sex"
            value={value}
            options={[
              { value: 'all', label: 'All' },
              { value: 'female', label: 'Female' },
              { value: 'male', label: 'Male' },
            ]}
            onChange={setValue}
          />
        </div>
      );
    }

    render(<Wrapper />);
    const trigger = screen.getByLabelText('Sex');
    expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    // Open with ArrowDown, move down to Female, press Enter
    trigger.focus();
    await user.keyboard('{ArrowDown}');
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('listbox', { name: 'Sex' })).toBeInTheDocument();

    await user.keyboard('{ArrowDown}{Enter}');
    expect(trigger).toHaveTextContent('Female');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    // Open and close with Escape
    await user.click(trigger);
    expect(screen.getByRole('listbox', { name: 'Sex' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    // Open and close by clicking outside
    await user.click(trigger);
    expect(screen.getByRole('listbox', { name: 'Sex' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Outside target' }));
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});

describe('StatusMultiSelect', () => {
  it('displays single pill, multi-count summary, and All / Clear action inside menu', async () => {
    const user = userEvent.setup();

    function Wrapper() {
      const [selected, setSelected] = useState<GrowthStatus[]>([]);
      return <StatusMultiSelect selected={selected} onChange={setSelected} />;
    }

    render(<Wrapper />);
    const trigger = screen.getByLabelText('Status');
    expect(trigger).toHaveTextContent('All statuses');

    await user.click(trigger);
    await user.click(screen.getByRole('checkbox', { name: 'Severe' }));
    expect(trigger).toHaveTextContent('Severe');

    await user.click(screen.getByRole('checkbox', { name: 'At Risk' }));
    expect(trigger).toHaveTextContent('2 statuses');

    await user.click(screen.getByRole('button', { name: 'All / Clear' }));
    expect(trigger).toHaveTextContent('All statuses');
  });
});
