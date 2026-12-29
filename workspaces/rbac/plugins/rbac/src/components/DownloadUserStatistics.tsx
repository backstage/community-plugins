/*
 * Copyright 2024 The Backstage Authors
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
import { MouseEvent, useState } from 'react';

import { useApi } from '@backstage/frontend-plugin-api';

import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';

import { licensedUsersApiRef } from '../api/LicensedUsersClient';
import { useTranslation } from '../hooks/useTranslation';

function DownloadCSVLink() {
  const licensedUsersClient = useApi(licensedUsersApiRef);
  const { t } = useTranslation();
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async (
    event: MouseEvent<HTMLAnchorElement, globalThis.MouseEvent>,
  ) => {
    event.preventDefault(); // Prevent the default link behavior

    if (isDownloading) {
      return;
    }

    setIsDownloading(true);

    try {
      const response = await licensedUsersClient.downloadStatistics();

      if (response.ok) {
        // Get the CSV data as a string
        const csvData = await response.text();

        // Create a Blob from the CSV data
        const blob = new Blob([csvData], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);

        // Create a temporary link to trigger the download
        const a = document.createElement('a');
        a.href = url;
        a.download = t('common.csvFilename');
        document.body.appendChild(a);
        a.click();

        // Clean up the temporary link and object URL
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      } else {
        throw new Error(
          `Failed to download the csv file with list licensed users  ${response.statusText}`,
        );
      }
    } catch {
      // Avoid unhandled rejections from the click handler; loading state is
      // cleared in finally so the button can be retried.
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <Button
      href="/download-csv"
      onClick={handleDownload}
      disabled={isDownloading}
      startIcon={
        isDownloading ? (
          <CircularProgress size={14} color="inherit" />
        ) : undefined
      }
      sx={{
        color: theme => theme.palette.link,
        textDecoration: 'underline',
        marginTop: '1rem',
      }}
      size="small"
    >
      {t('common.exportCSV')}
    </Button>
  );
}

export default DownloadCSVLink;
