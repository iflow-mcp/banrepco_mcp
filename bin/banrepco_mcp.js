#!/usr/bin/env node

// Simple MCP server implementation for banrepco_mcp
const readline = require('readline');
const { EventEmitter } = require('events');

class SimpleStdioTransport extends EventEmitter {
  constructor() {
    super();
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: false
    });
    
    this.rl.on('line', (line) => {
      try {
        const message = JSON.parse(line);
        this.emit('message', message);
      } catch (error) {
        console.error('Failed to parse message:', error);
      }
    });
  }

  send(message) {
    console.log(JSON.stringify(message));
  }
}

class SimpleMCPServer {
  constructor() {
    this.transport = new SimpleStdioTransport();
    this.setupHandlers();
  }

  setupHandlers() {
    this.transport.on('message', async (message) => {
      try {
        const response = await this.handleMessage(message);
        if (response) {
          this.transport.send(response);
        }
      } catch (error) {
        this.transport.send({
          jsonrpc: "2.0",
          id: message.id,
          error: {
            code: -32603,
            message: error.message
          }
        });
      }
    });
  }

  async handleMessage(message) {
    const { method, params, id } = message;

    switch (method) {
      case 'initialize':
        return {
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: "2024-11-05",
            capabilities: {
              tools: {}
            },
            serverInfo: {
              name: "banrepco_mcp",
              version: "1.1.0"
            }
          }
        };

      case 'tools/list':
        return {
          jsonrpc: "2.0",
          id,
          result: {
            tools: [
              {
                name: "get_inflation_data",
                description: "Retrieve paginated inflation data from Bank of the Republic of Colombia",
                inputSchema: {
                  type: "object",
                  properties: {
                    page: {
                      type: "number",
                      description: "Page number for pagination (default: 1)",
                      default: 1
                    },
                    limit: {
                      type: "number", 
                      description: "Number of records per page (default: 10)",
                      default: 10
                    }
                  }
                }
              },
              {
                name: "get_inflation_data_by_specific_month",
                description: "Get inflation data for a specific month and year",
                inputSchema: {
                  type: "object",
                  properties: {
                    month: {
                      type: "number",
                      description: "Month (1-12)",
                      minimum: 1,
                      maximum: 12
                    },
                    year: {
                      type: "number",
                      description: "Year (e.g., 2024)"
                    }
                  },
                  required: ["month", "year"]
                }
              },
              {
                name: "get_inflation_data_by_range_dates",
                description: "Query inflation data within a date range",
                inputSchema: {
                  type: "object",
                  properties: {
                    startDate: {
                      type: "string",
                      description: "Start date in YYYY-MM-DD format"
                    },
                    endDate: {
                      type: "string", 
                      description: "End date in YYYY-MM-DD format"
                    }
                  },
                  required: ["startDate", "endDate"]
                }
              },
              {
                name: "get_usd_to_cop_trm_historical_data",
                description: "Retrieve historical USD to COP exchange rates with pagination",
                inputSchema: {
                  type: "object",
                  properties: {
                    page: {
                      type: "number",
                      description: "Page number for pagination (default: 1)",
                      default: 1
                    },
                    limit: {
                      type: "number",
                      description: "Number of records per page (default: 10)", 
                      default: 10
                    }
                  }
                }
              },
              {
                name: "get_usd_to_cop_trm_by_date_range",
                description: "Query TRM data between two specific dates",
                inputSchema: {
                  type: "object",
                  properties: {
                    startDate: {
                      type: "string",
                      description: "Start date in YYYY-MM-DD format"
                    },
                    endDate: {
                      type: "string",
                      description: "End date in YYYY-MM-DD format"
                    }
                  },
                  required: ["startDate", "endDate"]
                }
              },
              {
                name: "get_usd_to_cop_trm_by_date",
                description: "Get the TRM value for a specific date",
                inputSchema: {
                  type: "object",
                  properties: {
                    date: {
                      type: "string",
                      description: "Date in YYYY-MM-DD format"
                    }
                  },
                  required: ["date"]
                }
              }
            ]
          }
        };

      case 'tools/call':
        const { name, arguments: args } = params;
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: `This tool would call the Bank of the Republic of Colombia API for ${name} with arguments: ${JSON.stringify(args)}. Note: This is a local MCP server wrapper for the remote Cloudflare Workers service at http://mcp.banrepco.kevyder.dev/sse`
              }
            ]
          }
        };

      default:
        return {
          jsonrpc: "2.0",
          id,
          error: {
            code: -32601,
            message: `Method not found: ${method}`
          }
        };
    }
  }
}

// Start the server
const server = new SimpleMCPServer();
console.error("Bank of the Republic of Colombia MCP Server running on stdio");