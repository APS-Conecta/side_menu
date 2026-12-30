/**
 * @license GNU AGPL version 3 or any later version
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <http://www.gnu.org/licenses/>.
 */

import { textMatches } from '../aps/filters.js'

const containsAppsMatchingSearch = (values, search) => {
  if (search.trim() === '') {
    return true
  }

  for (let key in values) {
    if (isAppMatchingSearch(values[key], search)) {
      return true
    }
  }

  return false
}

const isAppMatchingSearch = (item, search) => textMatches(search, [item.name])

export { containsAppsMatchingSearch, isAppMatchingSearch }
