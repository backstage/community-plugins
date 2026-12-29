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

import { createTranslationMessages } from '@backstage/frontend-plugin-api';
import { rbacTranslationRef } from './ref';

/**
 * Italian translation for plugin.rbac.
 * @public
 */
const rbacTranslationIt = createTranslationMessages({
  ref: rbacTranslationRef,
  full: true,
  messages: {
    'page.title': 'RBAC',
    'page.createRole': 'Crea ruolo',
    'page.editRole': 'Modifica ruolo',
    'table.searchPlaceholder': 'Filtra',
    'table.labelRowsSelect': 'Righe',
    'table.labelDisplayedRows': '{from}-{to} di {count}',
    'table.labelRowsPerPage': 'Righe per pagina:',
    'table.title': 'Tutti i ruoli',
    'table.titleWithCount': 'Tutti i ruoli ({{count}})',
    'table.headers.name': 'Nome',
    'table.headers.source': 'Origine',
    'table.headers.usersAndGroups': 'Utenti e gruppi',
    'table.headers.accessiblePlugins': 'Plugin accessibili',
    'table.headers.actions': 'Azioni',
    'table.sources.appConfig': 'Config. app',
    'table.sources.csv': 'CSV',
    'table.sources.form': 'Modulo',
    'table.sources.legacy': 'Legacy',
    'table.sources.tooltips.appConfig':
      'Definito in permission.rbac.admin in app-config.yaml.',
    'table.sources.tooltips.csv':
      'Definito nel file di criteri CSV referenziato da permission.rbac.policies-csv-file in app-config.yaml.',
    'table.sources.tooltips.form':
      'Creato tramite il modulo RBAC nell’interfaccia utente. Può anche essere gestito tramite l’API REST.',
    'table.sources.tooltips.legacy':
      'Creato prima che le origini dei ruoli venissero registrate. Può essere gestito tramite l’API REST o il file di criteri CSV.',
    'table.sources.tooltips.generic':
      'Questo ruolo è gestito dalla relativa origine e non può essere modificato nell’interfaccia utente.',
    'table.sources.actionTooltips.appConfig':
      'Questo ruolo è gestito tramite la configurazione dell’applicazione (permission.rbac.admin in app-config.yaml). Aggiorna la configurazione e ridistribuisci per apportare modifiche.',
    'table.sources.actionTooltips.csv':
      'Questo ruolo è gestito tramite un file di criteri CSV. Aggiorna il file CSV e ridistribuisci per apportare modifiche.',
    'table.sources.actionTooltips.legacy':
      'Questo è un ruolo legacy e non può essere modificato nell’interfaccia utente. Aggiornalo tramite l’API REST o il file di criteri CSV.',
    'table.sources.actionTooltips.generic':
      'Questo ruolo è gestito dalla relativa origine e non può essere modificato nell’interfaccia utente.',
    'table.defaultRoleUsersAndGroups': 'Tutti gli utenti e tutti i gruppi',
    'table.emptyContent': 'Nessun record trovato',
    'toolbar.createButton': 'Crea',
    'toolbar.warning.title': 'Impossibile creare il ruolo.',
    'toolbar.warning.message':
      "Per abilitare il pulsante Crea/Modifica ruolo, verificare che gli utenti/gruppi richiesti siano disponibili nel catalogo perché non è possibile creare un ruolo senza utenti/gruppi; inoltre il ruolo associato all'utente deve disporre dei criteri di autorizzazione menzionati <link>qui</link>.",
    'toolbar.warning.linkText': 'qui',
    'toolbar.warning.note': 'Nota',
    'toolbar.warning.noteText':
      "Anche dopo aver inserito utenti/gruppi nel catalogo e applicato le autorizzazioni precedenti, se il pulsante Crea/Modifica è ancora disabilitato, contattare l'amministratore poiché potrebbero essere presenti limitazioni condizionali all'accesso al pulsante Crea/Modifica.",
    'errors.notFound': 'Non trovato',
    'errors.notAllowed': 'Permessi insufficienti per accedere a questa pagina',
    'errors.unauthorized': 'Nessuna autorizzazione a creare un ruolo',
    'errors.rbacDisabled':
      'Abilitare il plugin backend RBAC per utilizzare questa funzionalità.',
    'errors.rbacDisabledInfo':
      'Per abilitare RBAC, impostare `permission.enabled` su `true` nel file app-config.',
    'errors.fetchRoles':
      'Si è verificato un errore durante il recupero dei ruoli',
    'errors.fetchRole':
      'Si è verificato un errore durante il recupero del ruolo',
    'errors.fetchPoliciesErr':
      'Errore durante il recupero dei criteri. {{error}}',
    'errors.fetchPolicies':
      'Si è verificato un problema durante il recupero delle policy di autorizzazione',
    'errors.fetchPlugins': 'Errore durante il recupero dei plugin. {{error}}',
    'errors.fetchConditionalPermissionPolicies':
      'Errore durante il recupero dei criteri di autorizzazione condizionale. {{error}}',
    'errors.fetchConditions':
      'Si è verificato un errore durante il recupero delle condizioni del ruolo',
    'errors.fetchUsersAndGroups':
      'Si è verificato un problema durante il recupero degli utenti e dei gruppi',
    'errors.createRole': 'Impossibile creare il ruolo.',
    'errors.editRole': 'Impossibile modificare il ruolo.',
    'errors.deleteRole': 'Impossibile eliminare il ruolo.',
    'errors.defaultRoleReadOnly': 'Il ruolo predefinito è in sola lettura.',
    'errors.roleCreatedSuccess':
      'Il ruolo è stato creato correttamente ma non è possibile aggiungere criteri di autorizzazione al ruolo.',
    'errors.roleCreatedConditionsSuccess':
      'Ruolo creato correttamente ma non è possibile aggiungere condizioni al ruolo.',
    'roleForm.titles.createRole': 'Crea ruolo',
    'roleForm.titles.editRole': 'Modifica ruolo',
    'roleForm.titles.nameAndDescription':
      'Inserire il nome, la descrizione e il proprietario del ruolo',
    'roleForm.titles.usersAndGroups': 'Aggiungi utenti e gruppi',
    'roleForm.titles.permissionPolicies': 'Aggiungi criteri di autorizzazione',
    'roleForm.review.reviewAndCreate': 'Rivedi e crea',
    'roleForm.review.reviewAndSave': 'Rivedi e salva',
    'roleForm.review.nameDescriptionOwner':
      'Nome, descrizione e proprietario del ruolo',
    'roleForm.review.permissionPoliciesWithCount':
      'Politiche di autorizzazione ({{count}})',
    'roleForm.review.changes.title': 'Modifiche a questo ruolo',
    'roleForm.review.changes.noChanges':
      'Non sono state apportate modifiche a questo ruolo.',
    'roleForm.review.changes.added': 'Aggiunto',
    'roleForm.review.changes.removed': 'Rimosso',
    'roleForm.review.changes.changed': 'Modificato',
    'roleForm.review.changes.valueChanged':
      '{{field}}: da "{{previous}}" a "{{current}}"',
    'roleForm.review.changes.permissionPolicies': 'Politiche di autorizzazione',
    'roleForm.review.changes.conditionalPolicies':
      'Politiche di accesso condizionale',
    'roleForm.steps.next': 'Successivo',
    'roleForm.steps.back': 'Indietro',
    'roleForm.steps.cancel': 'Cancella',
    'roleForm.steps.reset': 'Reset',
    'roleForm.steps.create': 'Crea',
    'roleForm.steps.save': 'Salva',
    'roleForm.fields.name.label': 'Nome',
    'roleForm.fields.name.helperText': 'Inserire il nome del ruolo',
    'roleForm.fields.description.label': 'Descrizione',
    'roleForm.fields.description.helperText':
      'Facoltativo: inserire una breve descrizione del ruolo (finalità del ruolo)',
    'roleForm.fields.owner.label': 'Proprietario',
    'roleForm.fields.owner.helperText':
      "Facoltativo: inserire un utente o un gruppo che avrà l'autorizzazione a modificare questo ruolo e a creare ruoli aggiuntivi. Nel passaggio successivo, specificare quali utenti possono assegnare ai loro ruoli e a quali plugin possono concedere l'accesso. Se vuoto, l'autore viene assegnato automaticamente al momento della creazione.",
    'deleteDialog.title': 'Elimina ruolo',
    'deleteDialog.question': 'Eliminare questo ruolo?',
    'deleteDialog.confirmation':
      "Eliminare il ruolo **{{roleName}}**? L'eliminazione di questo ruolo è irreversibile e ne rimuoverà la funzionalità dal sistema. Procedere con cautela. I **{{members}}** associati a questo ruolo perderanno l'accesso a tutti i **{{permissions}} criteri di autorizzazione** specificati in questo ruolo.",
    'deleteDialog.roleNameLabel': 'Nome ruolo',
    'deleteDialog.roleNameHelper': 'Digitare il nome del ruolo per confermare',
    'deleteDialog.deleteButton': 'Elimina',
    'deleteDialog.cancelButton': 'Cancella',
    'deleteDialog.successMessage': 'Ruolo {{roleName}} eliminato correttamente',
    'snackbar.success': 'Attività riuscita',
    'dialog.cancelRoleCreation': 'Annulla la creazione del ruolo',
    'dialog.exitRoleCreation': 'Abbandonare la creazione del ruolo?',
    'dialog.exitRoleEditing': 'Abbandonare la modifica del ruolo?',
    'dialog.exitWarning':
      '\n\nAbbandonando questa pagina, le informazioni immesse vengono eliminate definitivamente. Uscire?',
    'dialog.discard': 'Annulla',
    'dialog.cancel': 'Cancella',
    'conditionalAccess.condition': 'Condizione',
    'conditionalAccess.allOf': 'Tutti',
    'conditionalAccess.anyOf': 'QualunqueDi',
    'conditionalAccess.not': 'Non',
    'conditionalAccess.addNestedCondition': 'Aggiungi condizione nidificata',
    'conditionalAccess.addRule': 'Aggiungi regola',
    'conditionalAccess.nestedConditionTooltip':
      "Le condizioni nidificate sono **regole a un livello all'interno di una condizione principale**. Permette di concedere l'accesso appropriato utilizzando autorizzazioni dettagliate basate su varie condizioni. È possibile aggiungere più condizioni nidificate.",
    'conditionalAccess.nestedConditionExample':
      "Ad esempio, è possibile consentire l'accesso a tutti i tipi di entità nella condizione principale e utilizzare una condizione nidificata per limitare l'accesso alle entità di proprietà dell'utente.",
    'permissionPolicies.helperText':
      "Per impostazione predefinita, agli utenti non è concesso l'accesso ad alcun plugin. Per concedere l'accesso all'utente, selezionare i plugin da abilitare. Quindi, selezionare le azioni per cui concedere l'autorizzazione all'utente.",
    'permissionPolicies.allPlugins': 'Tutti i plugin ({{count}})',
    'permissionPolicies.errorFetchingPolicies':
      'Errore durante il recupero dei criteri di autorizzazione: {{error}}',
    'permissionPolicies.resourceTypeTooltip':
      'tipo di risorsa: {{resourceType}}',
    'permissionPolicies.advancedPermissionsTooltip':
      "Utilizza autorizzazioni personalizzate avanzate per consentire l'accesso a parti specifiche del tipo di risorsa selezionato.",
    'permissionPolicies.noAdvancedPermissionsTooltip':
      'La personalizzazione avanzata non è supportata per questo tipo di risorsa.',
    'permissionPolicies.pluginsSelected': '{{count}} plugin',
    'permissionPolicies.noPluginsSelected': 'Nessun plugin selezionato',
    'permissionPolicies.search': 'Ricerca',
    'permissionPolicies.noRecordsToDisplay': 'Nessun record da visualizzare.',
    'permissionPolicies.selectedPluginsAppearHere':
      'I plugin selezionati vengono visualizzati qui.',
    'permissionPolicies.selectPlugins': 'Selezionare i plugin',
    'permissionPolicies.noPluginsFound': 'Nessun plugin trovato.',
    'permissionPolicies.plugin': 'Plugin',
    'permissionPolicies.permission': 'Autorizzazione',
    'permissionPolicies.policies': 'Criteri',
    'permissionPolicies.conditional': 'Condizionale',
    'permissionPolicies.rules': 'regole',
    'permissionPolicies.rule': 'regola',
    'permissionPolicies.permissionPolicies': 'Criteri di autorizzazione',
    'permissionPolicies.permissions': 'autorizzazioni',
    'common.noResults': 'Nessun risultato per questo intervallo di date.',
    'common.exportCSV': 'Esporta CSV',
    'common.csvFilename': 'data-export.csv',
    'common.noMembers': 'Nessun membro',
    'common.groups': 'gruppi',
    'common.group': 'gruppo',
    'common.users': 'utenti',
    'common.user': 'utente',
    'common.use': 'Utilizza',
    'common.refresh': 'Aggiorna',
    'common.edit': 'Modifica',
    'common.unauthorizedToEdit': 'Non autorizzato a modificare',
    'common.noRecordsFound': 'Nessun record trovato',
    'common.selectUsersAndGroups': 'Selezionare utenti e gruppi',
    'common.addMembersAndGroups': 'Aggiungi membri e gruppi',
    'common.searchMembers': 'Cerca',
    'common.searchByName': 'Cerca per nome',
    'common.kind': 'Tipo',
    'common.kindAll': 'Tutti',
    'common.namespace': 'Namespace',
    'common.namespaceAll': 'Tutti',
    'common.allResults': 'Tutti ({{count}})',
    'common.selectedCount': '{{count}} selezionati',
    'common.add': 'Aggiungi',
    'common.clearSearch': 'cancella ricerca',
    'common.closeDrawer': 'Chiudi il riquadro',
    'common.remove': 'Rimuovi',
    'common.addRule': 'Aggiungi regola',
    'common.selectRule': 'Selezionare una regola',
    'common.rule': 'Regola',
    'common.removeNestedCondition': 'Rimuovi condizione nidificata',
    'common.overview': 'Panoramica',
    'common.about': 'Informazioni',
    'common.description': 'Descrizione',
    'common.modifiedBy': 'Modificato da',
    'common.lastModified': 'Ultima modifica',
    'common.owner': 'Proprietario',
    'common.noUsersAndGroupsSelected': 'Nessun utente e gruppo selezionato',
    'common.selectedUsersAndGroupsAppearHere':
      'Qui vengono visualizzati gli utenti e i gruppi selezionati.',
    'common.name': 'Nome',
    'common.type': 'Tipo',
    'common.members': 'Membri',
    'common.actions': 'Azioni',
    'common.removeMember': 'Rimuovi membro',
    'common.delete': 'Elimina',
    'common.deleteRole': 'Elimina ruolo',
    'common.update': 'Aggiorna',
    'common.editRole': 'Modifica ruolo',
    'common.checkingPermissions': 'Controllo delle autorizzazioni in corso…',
    'common.unauthorizedTo': 'Non autorizzato a {{action}}',
    'common.performThisAction': 'eseguire questa azione',
    'common.unableToCreatePermissionPolicies':
      'Impossibile creare i criteri di autorizzazione.',
    'common.unableToDeletePermissionPolicies':
      'Impossibile eliminare i criteri di autorizzazione.',
    'common.unableToRemoveConditions':
      'Impossibile rimuovere le condizioni dal ruolo.',
    'common.unableToUpdateConditions': 'Impossibile aggiornare le condizioni.',
    'common.unableToAddConditions':
      'Impossibile aggiungere condizioni al ruolo.',
    'common.roleActionSuccessfully':
      'Ruolo {{roleName}} {{action}} eseguito correttamente',
    'common.unableToFetchRole': 'Impossibile recuperare il ruolo: {{error}}',
    'common.unableToFetchMembers': 'Impossibile recuperare i membri: {{error}}',
    'common.roleAction': 'ruolo {{action}}',
    'common.membersCount': '{{count}} membri',
    'common.parentGroupCount': '{{count}} gruppo padre',
    'common.childGroupsCount': '{{count}} gruppi figlio',
    'common.searchAndSelectUsersGroups':
      'Per cercare e selezionare gli utenti e i gruppi da aggiungere. Gli utenti e i gruppi selezionati appariranno nella tabella sottostante.',
    'common.searchAndFilterCatalog':
      'Cerca e filtra il catalogo per aggiungere utenti e gruppi. Sostituisce un menu a discesa di 100 elementi per elenchi di membri di grandi dimensioni.',
    'common.noUsersAndGroupsFound': 'Nessun utente e gruppo trovato.',
    'common.noMembersMatchSearch': 'Nessun membro corrisponde alla ricerca.',
    'common.errorFetchingUserGroups':
      'Errore durante il recupero di utenti e gruppi: {{error}}',
    'common.nameRequired': 'Il nome è obbligatorio',
    'common.noMemberSelected': 'Nessun membro selezionato',
    'common.noPluginSelected': 'Nessun plugin selezionato',
    'common.pluginRequired': 'Il plugin è obbligatorio',
    'common.permissionRequired': "L'autorizzazione è obbligatoria",
    'common.editCell': 'Modifica...',
    'common.selectCell': 'Seleziona...',
    'common.expandRow': 'espandi riga',
    'common.configureAccessFor': "Configurare l'accesso per il",
    'common.defaultResourceTypeVisible':
      'Per impostazione predefinita, il tipo di risorsa selezionato è visibile a tutti gli utenti aggiunti. Per limitare o concedere autorizzazioni a regole specifiche del plugin, selezionarle e aggiungere i parametri.',
    'common.tableAction': 'Azione tabella',
    'permissionsMatrix.tabs.label': 'Viste RBAC',
    'permissionsMatrix.tabs.roles': 'Ruoli',
    'permissionsMatrix.tabs.permissionsByPlugin': 'Autorizzazioni per plugin',
    'permissionsMatrix.title': 'Autorizzazioni per plugin',
    'permissionsMatrix.description':
      'Panoramica in sola lettura delle autorizzazioni concesse a ciascun ruolo, raggruppate per plugin.',
    'permissionsMatrix.roleColumn': 'Ruolo',
    'permissionsMatrix.filterRoles': 'Filtra ruoli',
    'permissionsMatrix.roles': 'Ruoli',
    'permissionsMatrix.plugin': 'Plugin',
    'permissionsMatrix.allPlugins': 'Tutti i plugin',
    'permissionsMatrix.policy': 'Politica',
    'permissionsMatrix.allPolicies': 'Tutte le politiche',
    'permissionsMatrix.legend': 'Legenda',
    'permissionsMatrix.viewOnlyRole': 'Ruolo in sola lettura',
    'permissionsMatrix.conditionalRules': 'Regole di accesso condizionale',
    'permissionsMatrix.emptyRoles': 'Nessun ruolo trovato',
    'permissionsMatrix.noMatches':
      'Nessuna autorizzazione corrisponde ai filtri attuali',
    'permissionsMatrix.emptyPermissions':
      'Nessuna autorizzazione dei plugin trovata',
    'permissionsMatrix.decisions.allow': 'Consenti',
    'permissionsMatrix.decisions.deny': 'Nega',
    'permissionsMatrix.decisions.conditional': 'Condizionale',
    'permissionsMatrix.decisions.none': 'Non impostato',
    'permissionsMatrix.errors.fetchPermissions':
      'Si è verificato un errore durante il recupero delle autorizzazioni dei plugin',
    'accessCheck.tab': 'Verifica degli accessi',
    'accessCheck.description':
      'Verifica quali autorizzazioni ha un utente e da quale ruolo o gruppo proviene ogni decisione.',
    'accessCheck.selectUser': 'Utente',
    'accessCheck.selectUserPrompt':
      'Seleziona un utente per vedere le sue autorizzazioni.',
    'accessCheck.rolesTitle': 'Ruoli',
    'accessCheck.noRoles': "L'utente non ha ruoli.",
    'accessCheck.directAssignment': 'assegnazione diretta',
    'accessCheck.viaGroup': 'tramite {{ref}}',
    'accessCheck.appliesToEveryUser': 'si applica a tutti gli utenti',
    'accessCheck.superUser':
      'Questo utente è configurato come super utente: tutte le autorizzazioni sono consentite.',
    'accessCheck.permissionsTitle': 'Autorizzazioni',
    'accessCheck.conditionalNote':
      'I risultati condizionali vengono valutati dal plugin competente rispetto alla risorsa al momento della richiesta; non sono una risposta definitiva.',
    'accessCheck.plugin': 'Plugin',
    'accessCheck.permission': 'Autorizzazione',
    'accessCheck.action': 'Azione',
    'accessCheck.access': 'Accesso',
    'accessCheck.source': 'Concesso o negato da',
    'accessCheck.noMatchingPolicy': 'Nessuna politica corrispondente',
    'accessCheck.superUserSource': 'Super utente',
    'accessCheck.filterPermissions': 'Filtra le autorizzazioni',
    'accessCheck.allResults': 'Tutti i risultati',
    'accessCheck.noMatches':
      'Nessuna autorizzazione corrisponde ai filtri attuali',
    'accessCheck.errors.checkAccess':
      'Si è verificato un errore durante la verifica degli accessi',
  },
});

export default rbacTranslationIt;
