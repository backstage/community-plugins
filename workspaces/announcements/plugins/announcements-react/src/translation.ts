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
import {
  createTranslationRef,
  type TranslationRef,
} from '@backstage/frontend-plugin-api';

/** @public */
export const announcementsTranslationRef: TranslationRef<
  'announcements',
  {
    readonly 'announcementForm.title': 'Title';
    readonly 'announcementForm.excerpt': 'Excerpt';
    readonly 'announcementForm.active': 'Active';
    readonly 'announcementForm.submit': 'Submit';
    readonly 'announcementForm.editAnnouncement': 'Edit announcement';
    readonly 'announcementForm.newAnnouncement': 'New announcement';
    readonly 'announcementForm.startAt': 'Announcement start date';
    readonly 'announcementForm.untilDate': 'Announcement end date';
    readonly 'announcementForm.onBehalfOf': 'On behalf of';
    readonly 'announcementForm.categoryInput.create': 'Create';
    readonly 'announcementForm.categoryInput.label': 'Category';
    readonly 'announcementForm.tagsInput.create': 'Create';
    readonly 'announcementForm.tagsInput.label': 'Tags';
    readonly 'announcementForm.tagsLabel': 'Tags';
    readonly 'announcementForm.sendNotification': 'Send Notification';
    readonly 'announcementsPage.announcements': 'Announcements';
    readonly 'announcementsPage.newAnnouncement': 'New announcement';
    readonly 'announcementsPage.genericNew': 'New';
    readonly 'announcementsPage.card.by': 'By';
    readonly 'announcementsPage.card.in': 'in';
    readonly 'announcementsPage.card.edit': 'Edit';
    readonly 'announcementsPage.card.delete': 'Delete';
    readonly 'announcementsPage.card.occurred': 'Occurred ';
    readonly 'announcementsPage.card.scheduled': 'Scheduled ';
    readonly 'announcementsPage.card.today': 'Today';
    readonly 'announcementsPage.contextMenu.admin': 'Manage announcements';
    readonly 'announcementsPage.filter.label': 'Filters:';
    readonly 'announcementsPage.filter.category': 'Category';
    readonly 'announcementsPage.filter.categoryPlaceholder': 'Select a category';
    readonly 'announcementsPage.filter.categorySearchPlaceholder': 'Search categories...';
    readonly 'announcementsPage.filter.tags': 'Tags';
    readonly 'announcementsPage.filter.tagsPlaceholder': 'Select tags';
    readonly 'announcementsPage.filter.tagsSearchPlaceholder': 'Search tags...';
    readonly 'announcementsPage.filter.clear': 'Clear Filters';
    readonly 'announcementsPage.filter.noFilteredAnnouncementsFound': 'No announcements found with the selected filters.';
    readonly 'announcementsPage.errorLoadingAnnouncements': 'Error loading announcements.';
    readonly 'announcementsPage.noAnnouncementsFound': 'No announcements found.';
    readonly 'confirmDeleteDialog.title': 'Are you sure you want to delete?';
    readonly 'confirmDeleteDialog.cancel': 'Cancel';
    readonly 'confirmDeleteDialog.delete': 'Delete';
    readonly 'announcementsCard.seeAll': 'See all';
    readonly 'announcementsCard.announcements': 'Announcements';
    readonly 'announcementsCard.new': 'New';
    readonly 'announcementsCard.in': 'in';
    readonly 'announcementsCard.noAnnouncements': 'No announcements yet, want to';
    readonly 'announcementsCard.addOne': 'add one';
    readonly 'announcementsCard.occurred': 'Occurred';
    readonly 'announcementsCard.scheduled': 'Scheduled';
    readonly 'announcementsCard.today': 'Today';
    readonly 'announcementSearchResultListItem.published': 'Published';
    readonly 'announcementSearchResultListItem.announcement': 'Announcement';
    readonly 'announcementsTimeline.noAnnouncements': 'No announcements';
    readonly 'announcementsTimeline.error': 'Error';
    readonly 'categoriesForm.newCategory': 'New category';
    readonly 'categoriesForm.editCategory': 'Edit category';
    readonly 'categoriesForm.titleLabel': 'Title';
    readonly 'categoriesForm.submit': 'Submit';
    readonly 'categoriesForm.errors.alreadyExists': 'A category with this name already exists.';
    readonly 'categoriesTable.categoryDeleted': 'Category deleted.';
    readonly 'categoriesTable.slug': 'Slug';
    readonly 'categoriesTable.title': 'Title';
    readonly 'categoriesTable.actions': 'Actions';
    readonly 'categoriesTable.addTooltip': 'Add';
    readonly 'categoriesTable.noCategoriesFound': 'No categories found.';
    readonly 'categoriesPage.title': 'Categories';
    readonly 'categoriesPage.subtitle': 'Manage announcement categories';
    readonly 'tagsForm.newTag': 'New tag';
    readonly 'tagsForm.editTag': 'Edit tag';
    readonly 'tagsForm.titleLabel': 'Title';
    readonly 'tagsForm.submit': 'Submit';
    readonly 'tagsForm.errors.alreadyExists': 'A tag with this name already exists.';
    readonly 'tagsForm.errors.invalidTitle': 'Title is required.';
    readonly 'tagsForm.errors.tooLong': 'Title exceeds maximum length.';
    readonly 'newTagDialog.createdMessage': 'Tag created.';
    readonly 'newTagDialog.newTag': 'New tag';
    readonly 'newTagDialog.title': 'Title';
    readonly 'newTagDialog.cancelButton': 'Cancel';
    readonly 'newTagDialog.createButton': 'Create';
    readonly 'tagsPage.title': 'Tags';
    readonly 'tagsPage.subtitle': 'Manage announcement tags';
    readonly 'tagsTable.tagDeleted': 'Tag deleted.';
    readonly 'tagsTable.slug': 'Slug';
    readonly 'tagsTable.title': 'Title';
    readonly 'tagsTable.actions': 'Actions';
    readonly 'tagsTable.addTooltip': 'Add';
    readonly 'tagsTable.noTagsFound': 'No tags found.';
    readonly 'createAnnouncementPage.alertMessage': 'Announcement created.';
    readonly 'createAnnouncementPage.alertMessageWithNewCategory': 'with new category';
    readonly 'editAnnouncementPage.updatedMessage': 'Announcement updated.';
    readonly 'editAnnouncementPage.updatedMessageWithNewCategory': 'with new category';
    readonly 'editAnnouncementPage.notFoundMessage': 'Unable to find announcement';
    readonly 'editAnnouncementPage.edit': 'Edit';
    readonly 'viewAnnouncementPage.backToAnnouncements': 'Back to announcements';
    readonly 'viewAnnouncementPage.backToAdmin': 'Back to admin';
    readonly 'viewAnnouncementPage.notFound': 'Announcement not found';
    readonly 'viewAnnouncementPage.tagsAriaLabel': 'Announcement Tags';
    readonly 'viewAnnouncementPage.by': 'By';
    readonly 'viewAnnouncementPage.announcements': 'Announcements';
    readonly 'viewAnnouncementPage.views': 'views';
    readonly 'newAnnouncementBanner.markAsSeen': 'Mark as seen';
    readonly 'newCategoryDialog.createdMessage': 'Category created.';
    readonly 'newCategoryDialog.newCategory': 'New category';
    readonly 'newCategoryDialog.title': 'Title';
    readonly 'newCategoryDialog.cancelButton': 'Cancel';
    readonly 'newCategoryDialog.createButton': 'Create';
    readonly 'admin.adminPortal.announcementsLabels': 'Announcements';
    readonly 'admin.adminPortal.categoriesLabel': 'Categories';
    readonly 'admin.adminPortal.tagsLabel': 'Tags';
    readonly 'admin.adminPortal.title': 'Admin Portal for Announcements';
    readonly 'admin.adminPortal.subtitle': 'Manage announcements and categories';
    readonly 'admin.announcementsContent.alertMessage': 'Announcement created.';
    readonly 'admin.announcementsContent.alertMessageWithNewCategory': 'with new category';
    readonly 'admin.announcementsContent.cancelButton': 'Cancel';
    readonly 'admin.announcementsContent.createButton': 'Create announcement';
    readonly 'admin.announcementsContent.deletedMessage': 'Announcement deleted.';
    readonly 'admin.announcementsContent.announcements': 'Announcements';
    readonly 'admin.announcementsContent.noAnnouncementsFound': 'No announcements found';
    readonly 'admin.announcementsContent.table.title': 'Title';
    readonly 'admin.announcementsContent.table.body': 'Body';
    readonly 'admin.announcementsContent.table.publisher': 'Publisher';
    readonly 'admin.announcementsContent.table.onBehalfOf': 'On behalf of';
    readonly 'admin.announcementsContent.table.category': 'Category';
    readonly 'admin.announcementsContent.table.tags': 'Tags';
    readonly 'admin.announcementsContent.table.status': 'Status';
    readonly 'admin.announcementsContent.table.actions': 'Actions';
    readonly 'admin.announcementsContent.table.active': 'Active';
    readonly 'admin.announcementsContent.table.inactive': 'Inactive';
    readonly 'admin.announcementsContent.table.created_at': 'Created';
    readonly 'admin.announcementsContent.table.start_at': 'Start';
    readonly 'admin.announcementsContent.table.until_date': 'Until';
    readonly 'admin.announcementsContent.table.views': 'Views';
    readonly 'admin.categoriesContent.createdMessage': 'created';
    readonly 'admin.categoriesContent.deletedMessage': 'Category deleted.';
    readonly 'admin.categoriesContent.cancelButton': 'Cancel';
    readonly 'admin.categoriesContent.createButton': 'Create category';
    readonly 'admin.categoriesContent.table.categoryDeleted': 'Category deleted.';
    readonly 'admin.categoriesContent.table.slug': 'Slug';
    readonly 'admin.categoriesContent.table.title': 'Title';
    readonly 'admin.categoriesContent.table.actions': 'Actions';
    readonly 'admin.categoriesContent.table.addTooltip': 'Add';
    readonly 'admin.categoriesContent.table.noCategoriesFound': 'No categories found.';
    readonly 'admin.tagsContent.createdMessage': 'created';
    readonly 'admin.tagsContent.deletedMessage': 'Tag deleted.';
    readonly 'admin.tagsContent.cancelButton': 'Cancel';
    readonly 'admin.tagsContent.createButton': 'Create tag';
    readonly 'admin.tagsContent.table.tagDeleted': 'Tag deleted.';
    readonly 'admin.tagsContent.table.slug': 'Slug';
    readonly 'admin.tagsContent.table.title': 'Title';
    readonly 'admin.tagsContent.table.actions': 'Actions';
    readonly 'admin.tagsContent.table.addTooltip': 'Add';
    readonly 'admin.tagsContent.table.noTagsFound': 'No tags found.';
    readonly 'admin.tagsContent.errors.by': 'By';
    readonly 'admin.tagsContent.errors.announcements': 'Announcements';
    readonly 'admin.tagsContent.errors.alreadyExists': 'A tag with this name already exists.';
  }
> = createTranslationRef({
  id: 'announcements',
  messages: {
    announcementForm: {
      title: 'Title',
      excerpt: 'Excerpt',
      active: 'Active',
      submit: 'Submit',
      editAnnouncement: 'Edit announcement',
      newAnnouncement: 'New announcement',
      startAt: 'Announcement start date',
      untilDate: 'Announcement end date',
      onBehalfOf: 'On behalf of',
      categoryInput: {
        create: 'Create',
        label: 'Category',
      },
      tagsInput: {
        create: 'Create',
        label: 'Tags',
      },
      tagsLabel: 'Tags',
      sendNotification: 'Send Notification',
    },
    announcementsPage: {
      announcements: 'Announcements',
      newAnnouncement: 'New announcement',
      genericNew: 'New',
      card: {
        by: 'By',
        in: 'in',
        edit: 'Edit',
        delete: 'Delete',
        occurred: 'Occurred ',
        scheduled: 'Scheduled ',
        today: 'Today',
      },
      contextMenu: {
        admin: 'Manage announcements',
      },
      filter: {
        label: 'Filters:',
        category: 'Category',
        categoryPlaceholder: 'Select a category',
        categorySearchPlaceholder: 'Search categories...',
        tags: 'Tags',
        tagsPlaceholder: 'Select tags',
        tagsSearchPlaceholder: 'Search tags...',
        clear: 'Clear Filters',
        noFilteredAnnouncementsFound:
          'No announcements found with the selected filters.',
      },
      errorLoadingAnnouncements: 'Error loading announcements.',
      noAnnouncementsFound: 'No announcements found.',
    },
    confirmDeleteDialog: {
      title: 'Are you sure you want to delete?',
      cancel: 'Cancel',
      delete: 'Delete',
    },
    announcementsCard: {
      seeAll: 'See all',
      announcements: 'Announcements',
      new: 'New',
      in: 'in',
      noAnnouncements: 'No announcements yet, want to',
      addOne: 'add one',
      occurred: 'Occurred',
      scheduled: 'Scheduled',
      today: 'Today',
    },
    announcementSearchResultListItem: {
      published: 'Published',
      announcement: 'Announcement',
    },
    announcementsTimeline: {
      noAnnouncements: 'No announcements',
      error: 'Error',
    },
    categoriesForm: {
      newCategory: 'New category',
      editCategory: 'Edit category',
      titleLabel: 'Title',
      submit: 'Submit',
      errors: {
        alreadyExists: 'A category with this name already exists.',
      },
    },
    categoriesTable: {
      categoryDeleted: 'Category deleted.',
      slug: 'Slug',
      title: 'Title',
      actions: 'Actions',
      addTooltip: 'Add',
      noCategoriesFound: 'No categories found.',
    },
    categoriesPage: {
      title: 'Categories',
      subtitle: 'Manage announcement categories',
    },
    tagsForm: {
      newTag: 'New tag',
      editTag: 'Edit tag',
      titleLabel: 'Title',
      submit: 'Submit',
      errors: {
        alreadyExists: 'A tag with this name already exists.',
        invalidTitle: 'Title is required.',
        tooLong: 'Title exceeds maximum length.',
      },
    },
    newTagDialog: {
      createdMessage: 'Tag created.',
      newTag: 'New tag',
      title: 'Title',
      cancelButton: 'Cancel',
      createButton: 'Create',
    },

    tagsPage: {
      title: 'Tags',
      subtitle: 'Manage announcement tags',
    },

    tagsTable: {
      tagDeleted: 'Tag deleted.',
      slug: 'Slug',
      title: 'Title',
      actions: 'Actions',
      addTooltip: 'Add',
      noTagsFound: 'No tags found.',
    },
    createAnnouncementPage: {
      alertMessage: 'Announcement created.',
      alertMessageWithNewCategory: 'with new category',
    },
    editAnnouncementPage: {
      updatedMessage: 'Announcement updated.',
      updatedMessageWithNewCategory: 'with new category',
      notFoundMessage: 'Unable to find announcement',
      edit: 'Edit',
    },
    viewAnnouncementPage: {
      backToAnnouncements: 'Back to announcements',
      backToAdmin: 'Back to admin',
      notFound: 'Announcement not found',
      tagsAriaLabel: 'Announcement Tags',
      by: 'By',
      announcements: 'Announcements',
      views: 'views',
    },
    newAnnouncementBanner: {
      markAsSeen: 'Mark as seen',
    },
    newCategoryDialog: {
      createdMessage: 'Category created.',
      newCategory: 'New category',
      title: 'Title',
      cancelButton: 'Cancel',
      createButton: 'Create',
    },
    admin: {
      adminPortal: {
        announcementsLabels: 'Announcements',
        categoriesLabel: 'Categories',
        tagsLabel: 'Tags',
        title: 'Admin Portal for Announcements',
        subtitle: 'Manage announcements and categories',
      },
      announcementsContent: {
        alertMessage: 'Announcement created.',
        alertMessageWithNewCategory: 'with new category',
        cancelButton: 'Cancel',
        createButton: 'Create announcement',
        deletedMessage: 'Announcement deleted.',
        announcements: 'Announcements',
        noAnnouncementsFound: 'No announcements found',
        table: {
          title: 'Title',
          body: 'Body',
          publisher: 'Publisher',
          onBehalfOf: 'On behalf of',
          category: 'Category',
          tags: 'Tags',
          status: 'Status',
          actions: 'Actions',
          active: 'Active',
          inactive: 'Inactive',
          created_at: 'Created',
          start_at: 'Start',
          until_date: 'Until',
          views: 'Views',
        },
      },
      categoriesContent: {
        createdMessage: 'created',
        deletedMessage: 'Category deleted.',
        cancelButton: 'Cancel',
        createButton: 'Create category',
        table: {
          categoryDeleted: 'Category deleted.',
          slug: 'Slug',
          title: 'Title',
          actions: 'Actions',
          addTooltip: 'Add',
          noCategoriesFound: 'No categories found.',
        },
      },
      tagsContent: {
        createdMessage: 'created',
        deletedMessage: 'Tag deleted.',
        cancelButton: 'Cancel',
        createButton: 'Create tag',
        table: {
          tagDeleted: 'Tag deleted.',
          slug: 'Slug',
          title: 'Title',
          actions: 'Actions',
          addTooltip: 'Add',
          noTagsFound: 'No tags found.',
        },
        errors: {
          /** todo: could be deduped with announcementsPage.card.by */
          by: 'By',
          /** todo: could be deduped with announcementsCard.announcements, admin.adminPortal.announcementsLabels, admin.announcementsContent.announcements */
          announcements: 'Announcements',
          alreadyExists: 'A tag with this name already exists.',
        },
      },
    },
  },
});
