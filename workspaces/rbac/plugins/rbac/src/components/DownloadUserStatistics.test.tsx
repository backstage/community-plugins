/*
 * Copyright 2026 The Backstage Authors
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
import { useApi } from '@backstage/frontend-plugin-api';

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import DownloadCSVLink from './DownloadUserStatistics';

jest.mock('@backstage/frontend-plugin-api', () => ({
  ...jest.requireActual('@backstage/frontend-plugin-api'),
  useApi: jest.fn(),
}));

describe('DownloadCSVLink', () => {
  const useApiMock = useApi as jest.Mock;
  let createObjectURLSpy: jest.SpyInstance;
  let revokeObjectURLSpy: jest.SpyInstance;

  beforeEach(() => {
    createObjectURLSpy = jest
      .spyOn(window.URL, 'createObjectURL')
      .mockReturnValue('blob:mock-url');
    revokeObjectURLSpy = jest
      .spyOn(window.URL, 'revokeObjectURL')
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('disables the button while downloading and ignores additional clicks', async () => {
    let resolveDownload: (response: Response) => void = () => {};
    const downloadStatistics = jest.fn(
      () =>
        new Promise<Response>(resolve => {
          resolveDownload = resolve;
        }),
    );
    useApiMock.mockReturnValue({ downloadStatistics });

    const user = userEvent.setup();
    render(<DownloadCSVLink />);

    const button = await screen.findByRole('link', { name: 'Export CSV' });
    expect(button).not.toHaveAttribute('aria-disabled', 'true');

    await user.click(button);

    await waitFor(() => {
      expect(button).toHaveAttribute('aria-disabled', 'true');
    });
    expect(downloadStatistics).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('progressbar')).toBeInTheDocument();

    // MUI sets pointer-events: none on disabled link buttons, so a second
    // user click cannot fire — that is the protection under test.
    expect(button).toHaveClass('Mui-disabled');

    resolveDownload({
      ok: true,
      text: async () => 'name,email\n',
    } as Response);

    await waitFor(() => {
      expect(button).not.toHaveAttribute('aria-disabled', 'true');
    });
    expect(createObjectURLSpy).toHaveBeenCalled();
    expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:mock-url');
    expect(downloadStatistics).toHaveBeenCalledTimes(1);
  });

  it('re-enables the button when the download fails', async () => {
    const downloadStatistics = jest
      .fn()
      .mockRejectedValue(new Error('network error'));
    useApiMock.mockReturnValue({ downloadStatistics });

    const user = userEvent.setup();
    render(<DownloadCSVLink />);

    const button = await screen.findByRole('link', { name: 'Export CSV' });

    await user.click(button);

    await waitFor(() => {
      expect(button).not.toHaveAttribute('aria-disabled', 'true');
    });
    expect(downloadStatistics).toHaveBeenCalledTimes(1);
  });
});
