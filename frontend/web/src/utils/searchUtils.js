/**
 * Search Helper Utilities
 * Functions for filtering and searching data
 */

export const searchUtils = {
  /**
   * Filter clients by name, email, goal
   */
  filterClients: (clients, filters) => {
    if (!clients) return [];
    
    return clients.filter((client) => {
      if (filters.name && !client.name?.toLowerCase().includes(filters.name.toLowerCase())) {
        return false;
      }
      if (filters.email && !client.email?.toLowerCase().includes(filters.email.toLowerCase())) {
        return false;
      }
      if (filters.goal && !client.goal?.toLowerCase().includes(filters.goal.toLowerCase())) {
        return false;
      }
      if (filters.status && client.status !== filters.status) {
        return false;
      }
      return true;
    });
  },

  /**
   * Filter sessions by date, trainer, status
   */
  filterSessions: (sessions, filters) => {
    if (!sessions) return [];
    
    return sessions.filter((session) => {
      if (filters.date && session.date !== filters.date) {
        return false;
      }
      if (filters.trainer && !session.trainer_name?.toLowerCase().includes(filters.trainer.toLowerCase())) {
        return false;
      }
      if (filters.status && session.status !== filters.status) {
        return false;
      }
      return true;
    });
  },

  /**
   * Filter programs by type, difficulty, status
   */
  filterPrograms: (programs, filters) => {
    if (!programs) return [];
    
    return programs.filter((program) => {
      if (filters.type && program.type !== filters.type) {
        return false;
      }
      if (filters.difficulty && program.difficulty !== filters.difficulty) {
        return false;
      }
      if (filters.status && program.status !== filters.status) {
        return false;
      }
      return true;
    });
  },

  /**
   * Sort array by field
   */
  sortBy: (items, field, order = 'asc') => {
    if (!items) return [];
    
    return [...items].sort((a, b) => {
      const aVal = a[field];
      const bVal = b[field];
      
      if (typeof aVal === 'string') {
        return order === 'asc' 
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }
      
      return order === 'asc' ? aVal - bVal : bVal - aVal;
    });
  },

  /**
   * Pagination helper
   */
  paginate: (items, page = 1, pageSize = 10) => {
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    return {
      items: items.slice(start, end),
      total: items.length,
      pages: Math.ceil(items.length / pageSize),
      currentPage: page,
    };
  },
};
