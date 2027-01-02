/*
 * Copyright 2025 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChangesDrawer } from './ChangesDrawer';

function DrawerHarness() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open Changes
      </button>
      <ChangesDrawer
        open={open}
        onClose={() => setOpen(false)}
        changedFiles={[{ path: 'index.md', content: '# Updated', etag: '1' }]}
        originalContents={new Map([['index.md', '# Original']])}
      />
    </div>
  );
}

describe('ChangesDrawer', () => {
  it('moves focus into the modal dialog, closes on Escape, and restores focus', async () => {
    render(<DrawerHarness />);

    const trigger = screen.getByRole('button', { name: 'Open Changes' });
    await userEvent.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Review Changes' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.contains(document.activeElement)).toBe(true);

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });
});
